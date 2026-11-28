import "../ui/control/colorpicker.js"
import { cssVar } from "../lib/cssom/cssVar.js"

/**
 * @param {Record<string, string>} colors
 * @returns {any}
 */
export function colorPlans(colors) {
  return {
    colors: {
      tag: ".datatable.ma-xs.fit",
      content: {
        tag: "table.striped.w-full",
        content: [
          [
            { tag: "th", content: "Name" },
            { tag: "th", content: "Color" },
          ],
          ...Object.entries(colors).map(([property, label]) => {
            const id = `theme-colorpicker-${property}`
            return [
              { tag: "label", for: id, content: label },
              {
                tag: "ui-colorpicker",
                id,
                dataset: { property },
                value: cssVar.get(property),
              },
            ]
          }),
        ],
      },
    },
  }
}
