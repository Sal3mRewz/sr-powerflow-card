import { beforeEach, describe, expect, test, vi } from "vitest";

import { batterySchema } from "@flixlix-cards/shared/ui-editor/schema/battery";
import { gridSchema } from "@flixlix-cards/shared/ui-editor/schema/grid";
import { consumptionToList } from "@flixlix-cards/shared/ui-editor/utils/multi-entity-field";
import { PowerFlowCardPlusEditor } from "../src/ui-editor/ui-editor";

const { loadHaFormMock } = vi.hoisted(() => ({
  loadHaFormMock: vi.fn(),
}));

vi.mock("@flixlix-cards/shared/ui-editor/utils/load-ha-form", () => ({
  loadHaForm: loadHaFormMock,
}));

describe("power flow ui editor", () => {
  beforeEach(() => {
    loadHaFormMock.mockReset();
  });

  test("connectedCallback triggers ha-form loader", () => {
    const editor = new PowerFlowCardPlusEditor();

    editor.connectedCallback();

    expect(loadHaFormMock).toHaveBeenCalledTimes(1);
  });

  test("migrateLegacyFields maps legacy power decimal and threshold fields", () => {
    const editor = new PowerFlowCardPlusEditor();
    const configChanged = vi.fn();
    editor.addEventListener("config-changed", configChanged);
    (editor as any)._config = {
      type: "custom:power-flow-card-plus",
      entities: {},
      watt_threshold: 900,
      w_decimals: 1,
      kw_decimals: 2,
    };

    (editor as any)._migrateLegacyFields();

    const config = configChanged.mock.calls[0]?.[0]?.detail?.config;
    expect(config.kilo_threshold).toBe(900);
    expect(config.base_decimals).toBe(1);
    expect(config.kilo_decimals).toBe(2);
    expect(config.watt_threshold).toBeUndefined();
    expect(config.w_decimals).toBeUndefined();
    expect(config.kw_decimals).toBeUndefined();
  });

  test("migrateLegacyIndividualFields moves legacy slots into entities.individual", () => {
    const editor = new PowerFlowCardPlusEditor();
    const configChanged = vi.fn();
    editor.addEventListener("config-changed", configChanged);
    (editor as any)._config = {
      type: "custom:power-flow-card-plus",
      entities: {
        individual: [{ entity: "sensor.existing" }],
        individual1: { entity: "sensor.legacy_1" },
        individual2: [{ entity: "sensor.legacy_2" }, { entity: "sensor.legacy_3" }],
      },
    };

    (editor as any)._migrateLegacyIndividualFields();

    const config = configChanged.mock.calls[0]?.[0]?.detail?.config;
    expect(config.entities.individual).toEqual([
      { entity: "sensor.existing" },
      { entity: "sensor.legacy_1" },
      { entity: "sensor.legacy_2" },
      { entity: "sensor.legacy_3" },
    ]);
    expect(config.entities.individual1).toBeUndefined();
    expect(config.entities.individual2).toBeUndefined();
  });

  test("valueChanged nests updates into current entity page", () => {
    const editor = new PowerFlowCardPlusEditor();
    const configChanged = vi.fn();
    editor.addEventListener("config-changed", configChanged);
    (editor as any).hass = { localize: vi.fn() };
    (editor as any)._config = {
      type: "custom:power-flow-card-plus",
      entities: {
        grid: { entity: "sensor.old_grid" },
      },
    };
    (editor as any)._currentConfigPage = "grid";

    (editor as any)._valueChanged({
      detail: {
        value: { entity: "sensor.new_grid" },
      },
    });

    const config = configChanged.mock.calls[0]?.[0]?.detail?.config;
    expect(config.entities.grid).toEqual({ entity: "sensor.new_grid" });
  });

  const gridEdit = (value: unknown) => {
    const editor = new PowerFlowCardPlusEditor();
    const configChanged = vi.fn();
    editor.addEventListener("config-changed", configChanged);
    (editor as any).hass = { localize: vi.fn() };
    (editor as any)._config = { type: "custom:sr-powerflow-card", entities: { grid: {} } };
    (editor as any)._currentConfigPage = "grid";
    (editor as any)._valueChanged({ detail: { value } });
    return configChanged.mock.calls[0]?.[0]?.detail?.config.entities.grid;
  };

  test("saves several grid consumption entities joined with |", () => {
    expect(
      gridEdit({ entity: { consumption: ["sensor.a", "sensor.b"], production: "sensor.c" } })
    ).toEqual({ entity: { consumption: "sensor.a|sensor.b", production: "sensor.c" } });
  });

  test("saves one grid consumption entity as a plain entity id", () => {
    expect(gridEdit({ entity: { consumption: ["sensor.a"] } })).toEqual({
      entity: { consumption: "sensor.a" },
    });
  });

  test("drops the grid consumption entity when the list is emptied", () => {
    expect(gridEdit({ entity: { consumption: [], production: "sensor.c" } })).toEqual({
      entity: { production: "sensor.c" },
    });
  });

  test("leaves a combined grid entity alone", () => {
    expect(gridEdit({ entity: "sensor.net" })).toEqual({ entity: "sensor.net" });
  });

  test("shows a joined grid consumption entity as a list in the form", () => {
    expect(
      consumptionToList({ entity: { consumption: "sensor.a|sensor.b", production: "sensor.c" } })
    ).toEqual({ entity: { consumption: ["sensor.a", "sensor.b"], production: "sensor.c" } });
    expect(consumptionToList({ entity: "sensor.net" })).toEqual({ entity: "sensor.net" });
  });

  test("only the grid's consumption picker takes several entities", () => {
    const separated = (schema: readonly any[]) =>
      schema.find((s) => s.name === "entity" && s.schema?.[0]?.name === "consumption");
    const pickers = (schema: readonly any[]) =>
      Object.fromEntries(separated(schema).schema.map((s: any) => [s.name, s.selector.entity]));
    expect(pickers(gridSchema)).toEqual({ consumption: { multiple: true }, production: {} });
    expect(pickers(batterySchema)).toEqual({ consumption: {}, production: {} });
  });
});
