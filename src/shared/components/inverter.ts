import { shapeClass } from "@flixlix-cards/shared/const/shapes";
import { type InverterObject } from "@flixlix-cards/shared/states/raw/inverter";
import {
  type CardMainContext,
  type FlowCardPlusConfig,
  type GridObject,
  type NewDur,
} from "@flixlix-cards/shared/types";
import { checkShouldShowDots } from "@flixlix-cards/shared/utils/check-should-show-dots";
import { displayValue } from "@flixlix-cards/shared/utils/display-value";
import { showLine } from "@flixlix-cards/shared/utils/show-line";
import { styleLine } from "@flixlix-cards/shared/utils/style-line";
import { html, nothing, svg } from "lit";
import { styleMap } from "lit/directives/style-map.js";

type Side = "left" | "right" | "top" | "bottom";

/**
 * One straight flow line between the inverter and its neighbour on `side`. `towardsInverter`
 * says which way the dots move; `color` is the CSS colour of the line and its dots.
 */
const inverterFlow = (
  config: FlowCardPlusConfig,
  side: Side,
  power: number,
  towardsInverter: boolean,
  color: string,
  duration: number | undefined
) => {
  if (!showLine(config, power)) return nothing;
  const horizontal = side === "left" || side === "right";
  // Start and end of the line as a fraction of its box, from the neighbour to the inverter.
  const fromNeighbour = side === "left" || side === "top" ? ["0%", "100%"] : ["100%", "0%"];
  const [from, to] = towardsInverter ? fromNeighbour : [fromNeighbour[1], fromNeighbour[0]];
  const axis = horizontal ? "cx" : "cy";

  return html`<svg
    class="inverter-flow ${side}"
    style=${styleMap({ "--inverter-flow-color": color })}
  >
    ${horizontal
      ? svg`<line x1="0" y1="50%" x2="100%" y2="50%" class="${styleLine(power, config)}" />`
      : svg`<line x1="50%" y1="0" x2="50%" y2="100%" class="${styleLine(power, config)}" />`}
    ${checkShouldShowDots(config) && power > 0
      ? svg`<circle r="1.75" cx="${horizontal ? from : "50%"}" cy="${horizontal ? "50%" : from}">
          <animate
            attributeName="${axis}"
            from="${from}"
            to="${to}"
            dur="${duration ?? 1.66}s"
            repeatCount="indefinite"
          />
        </circle>`
      : nothing}
  </svg>`;
};

interface InverterElement {
  inverter: InverterObject;
  grid: GridObject;
  solar: any;
  battery: any;
  /** Power going from the inverter to the home. */
  homePower: number;
  hasHome: boolean;
  /** Whether solar sits in the row above the inverter. */
  hasSolar: boolean;
  /** Number of items in the inverter's row, so the side lines can reach their neighbours. */
  columns: number;
  newDur: NewDur;
}

/**
 * The inverter, in the middle of the card between the grid and the home. Its flow lines reach
 * out to the grid (left), home (right), solar (above) and battery (below).
 */
export const inverterElement = (
  main: CardMainContext,
  config: FlowCardPlusConfig,
  {
    inverter,
    grid,
    solar,
    battery,
    homePower,
    hasHome,
    hasSolar,
    columns,
    newDur,
  }: InverterElement
) => {
  const field = config.entities.inverter;
  const disableEntityClick = config.clickable_entities === false || !inverter.entity;

  const fromGrid = grid.state.fromGrid ?? 0;
  const toGrid = grid.state.toGrid ?? 0;
  const exporting = toGrid > fromGrid;
  const fromBattery = battery.state?.fromBattery ?? 0;
  const toBattery = battery.state?.toBattery ?? 0;
  const charging = toBattery > fromBattery;

  return html`<div
    class="circle-container inverter"
    style=${styleMap({
      "--inverter-columns": String(columns),
      "--inverter-color": inverter.color || undefined,
      "--text-inverter-color": field?.color_value ? "var(--inverter-color)" : undefined,
      "--icon-inverter-color": field?.color_icon === false ? "var(--primary-text-color)" : undefined,
    })}
  >
    ${grid.has
      ? inverterFlow(
          config,
          "left",
          Math.max(fromGrid, toGrid),
          !exporting,
          exporting ? "var(--energy-grid-return-color)" : "var(--energy-grid-consumption-color)",
          newDur.inverterGrid
        )
      : nothing}
    ${hasHome
      ? inverterFlow(config, "right", homePower, false, "var(--inverter-color)", newDur.inverterHome)
      : nothing}
    ${hasSolar
      ? inverterFlow(
          config,
          "top",
          solar.state?.total ?? 0,
          true,
          "var(--energy-solar-color)",
          newDur.inverterSolar
        )
      : nothing}
    ${battery.has
      ? inverterFlow(
          config,
          "bottom",
          Math.max(fromBattery, toBattery),
          !charging,
          charging ? "var(--energy-battery-in-color)" : "var(--energy-battery-out-color)",
          newDur.inverterBattery
        )
      : nothing}
    <div
      class="circle ${disableEntityClick ? "pointer-events-none" : ""} ${shapeClass(field)}"
      @click=${(e: MouseEvent) => {
        main.onEntityClick(e, field, inverter.entity);
      }}
      @dblclick=${(e: MouseEvent) => {
        main.onEntityDoubleClick(e, field, inverter.entity);
      }}
      @pointerdown=${(e: PointerEvent) => {
        main.onEntityPointerDown(e, field, inverter.entity);
      }}
      @pointerup=${(e: PointerEvent) => {
        main.onEntityPointerUp(e);
      }}
      @pointercancel=${(e: PointerEvent) => {
        main.onEntityPointerUp(e);
      }}
      @keyDown=${(e: { key: string; stopPropagation: () => void; target: HTMLElement }) => {
        if (e.key === "Enter") {
          main.openDetails(e, field, inverter.entity, "tap");
        }
      }}
    >
      <ha-ripple .disabled=${disableEntityClick}></ha-ripple>
      ${inverter.icon !== " "
        ? html`<ha-icon id="inverter-icon" .icon=${inverter.icon}></ha-icon>`
        : nothing}
      ${inverter.state !== undefined
        ? html`<span class="inverter"
            >${displayValue(main.hass, config, inverter.state, {
              decimals: field?.decimals,
              unit: field?.unit_of_measurement,
              unitWhiteSpace: field?.unit_white_space,
            })}</span
          >`
        : nothing}
    </div>
    <span class="label">${inverter.name}</span>
  </div>`;
};
