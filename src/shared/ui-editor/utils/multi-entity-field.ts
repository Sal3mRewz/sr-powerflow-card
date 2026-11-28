import { getEntityNames } from "@flixlix-cards/shared/states/utils/mutli-entity";

// The card adds up entities joined with "|" ("sensor.a|sensor.b"). The editor's multiple entity
// picker works with a list instead, so the grid's consumption entity is turned into a list for the
// form and back into a "|" string when saved. One entity is saved as a plain entity id, as before.

type FieldWithEntity = { entity?: unknown };

const hasSeparateEntities = (
  field: FieldWithEntity | undefined
): field is FieldWithEntity & { entity: Record<string, unknown> } =>
  !!field && typeof field.entity === "object" && field.entity !== null && !Array.isArray(field.entity);

/** For the form: "sensor.a|sensor.b" becomes ["sensor.a", "sensor.b"]. */
export const consumptionToList = <T extends FieldWithEntity | undefined>(field: T): T => {
  if (!hasSeparateEntities(field) || typeof field.entity.consumption !== "string") return field;
  const entities = getEntityNames(field.entity.consumption).filter(Boolean);
  return { ...field, entity: { ...field.entity, consumption: entities } };
};

/** For the config: ["sensor.a", "sensor.b"] becomes "sensor.a|sensor.b". */
export const consumptionToString = <T extends FieldWithEntity | undefined>(field: T): T => {
  if (!hasSeparateEntities(field) || !Array.isArray(field.entity.consumption)) return field;
  const entities = field.entity.consumption.filter(
    (entity): entity is string => typeof entity === "string" && entity !== ""
  );
  const { consumption: _consumption, ...rest } = field.entity;
  return {
    ...field,
    entity: entities.length ? { ...rest, consumption: entities.join("|") } : rest,
  };
};
