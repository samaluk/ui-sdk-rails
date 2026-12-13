# Images

Submit crop coordinates from the Rails Image Cropper and apply them to the original image.

Image Cropper manages the editing UI. It exposes a crop rectangle in source-image pixels along with a clockwise quarter-turn rotation and horizontal and vertical flips. The rectangle is relative to the image after those transforms. Use the same transform order when generating the final image. [Image Cropper component guide](../../primitives/visuals.md#image-cropper)

## Send the crop to Rails

Read the active crop when the form data is constructed. This works with a normal browser submission and with Turbo's `FormData` submission. It also captures the initial crop once the image has loaded, even if the visitor never moved a handle.

```ts
import { Controller } from "@hotwired/stimulus"
import { getPrimitive } from "@samaluk/ui-sdk-rails-stimulus"

type Crop = {
  x: number
  y: number
  width: number
  height: number
  rotation: 0 | 90 | 180 | 270
  flipX: boolean
  flipY: boolean
}

export class PhotoCropController extends Controller<HTMLFormElement> {
  static targets = ["cropper"]
  declare cropperTarget: HTMLElement

  serialize({ formData }: FormDataEvent) {
    const api = getPrimitive(this.cropperTarget)?.api as
      | { getCrop(): Crop | null }
      | undefined
    const crop = api?.getCrop()
    if (crop) formData.set("photo[crop]", JSON.stringify(crop))
  }
}
```

Register the controller as `photo-crop`. Set `data-controller="photo-crop"` and `data-action="formdata->photo-crop#serialize"` on the form, and `data-photo-crop-target="cropper"` on the Image Cropper root. Keep the original file input or the Rails-managed identifier for an existing image in the form. Render a visible crop boundary and handles, and give the selection and zoom controls enough space for touch and keyboard use.

Treat the crop as user input in Rails. Parse the JSON, validate the geometry and transform flags against the decoded image, then run the configured image processor. Define a fallback when no crop is sent, such as keeping the original image. For an application that previews or saves edits as they happen, the adapter also dispatches `cropchange` and `cropcommit` with the rectangle at `event.detail.value`.

## Produce the file in the browser

The upstream `@ui-sdk/core/image` subpath exposes `cropImage`. It can export a `File` from the crop, with requested dimensions and an output format such as PNG. Cross-origin image URLs need permission to read their pixels. Install the image utility separately if you choose that workflow. The Rails Stimulus archive ships Image Cropper and its editing API, and Rails can process the submitted crop with its own image pipeline. [Upstream Images guide](https://ui-sdk.dev/docs/core/image)
