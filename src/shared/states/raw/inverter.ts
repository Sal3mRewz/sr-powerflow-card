import { isEntityAvailable } from "@flixlix-cards/shared/states/utils/existence-entity";
import { getEntityStateWatts } from "@flixlix-cards/shared/states/utils/get-entity-state-watts";
import { type FlowCardPlusConfig } from "@flixlix-cards/shared/types";
import {
  computeFieldIcon,
  computeFieldName,
} from "@flixlix-cards/shared/utils/compute-field-attributes";
import { convertColorListToHex } from "@flixlix-cards/shared/utils/convert-color";
import { type HomeAssistant } from "custom-card-helpers";

export type InverterObject = {
  has: boolean;
  /** Entity opened on click and shown inside the inverter, if set. */
  entity: string | undefined;
  /** Power in watts from `entity`, or undefined when no entity is set or it is unavailable. */
  state: number | undefined;
  name: string;
  icon: string;
  color: string | undefined;
};

/**
 * Works out the inverter from `entities.inverter`. It is shown whenever `entities.inverter` is
 * set, unless `hide` is true. Its `entity` is optional: without one the inverter shows only its
 * icon, and the flows through it come from the grid, solar, battery and home.
 */
export const getInverterObject = (
  hass: HomeAssistant,
  config: FlowCardPlusConfig
): InverterObject => {
  const field = config.entities.inverter;
  const entity = field?.entity || undefined;
  return {
    has: !!field && field.hide !== true,
    entity,
    state: entity && isEntityAvailable(hass, entity) ? getEntityStateWatts(hass, entity) : undefined,
    name: computeFieldName(hass, field, "Inverter"),
    icon: computeFieldIcon(hass, field, "mdi:sine-wave"),
    color: Array.isArray(field?.color) ? convertColorListToHex(field.color) : field?.color,
  };
};
