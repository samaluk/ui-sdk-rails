import { toastRegion } from "@ui-sdk/core/toast"
import { toastProgress } from "@ui-sdk/core/renderer"
import type { PrimitiveCatalog } from "../registry"
import { mountToastRegion, toastPartProps, toastRegionOptions } from "../platform/toast"

export const platform = {
  "toast-region": {
    primitive: toastRegion,
    rootPart: "region",
    features: [toastProgress],
    options: ({ element }) => toastRegionOptions(element),
    props: ({ partElement, slot }) => toastPartProps(partElement, slot),
    mount: ({ element }, instance) =>
      mountToastRegion(element, instance as ReturnType<typeof toastRegion>),
    events: { onAction: false, action: false },
  },
} satisfies PrimitiveCatalog
