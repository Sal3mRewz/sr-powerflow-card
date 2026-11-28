import { shapeSchema } from "./_schema-base";

// Visual editor fields for `entities.inverter`. The inverter is shown once any of these is set,
// unless Hide is on.
export const inverterSchema = [
  {
    name: "entity",
    label: "Entity (optional)",
    selector: { entity: { filter: { domain: "sensor" } } },
  },
  {
    type: "grid",
    column_min_width: "200px",
    schema: [
      { name: "name", label: "Name", selector: { text: {} } },
      { name: "icon", label: "Icon", selector: { icon: {} } },
      shapeSchema,
      { name: "color", label: "Color", selector: { color_rgb: {} } },
      {
        name: "decimals",
        label: "Decimals",
        selector: { number: { mode: "box", min: 0, step: 1 } },
      },
      { name: "color_value", label: "Color Value", selector: { boolean: {} } },
      { name: "color_icon", label: "Color Icon", default: true, selector: { boolean: {} } },
      { name: "hide", label: "Hide", selector: { boolean: {} } },
    ],
  },
];
