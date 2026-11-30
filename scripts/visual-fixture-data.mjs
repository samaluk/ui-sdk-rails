import { writeFile } from "node:fs/promises"

const source = new URL("../vendor/ui/apps/playground/src/fixtures/", import.meta.url)
const target = new URL("../test/dummy/app/views/fixtures/visuals_data.json", import.meta.url)
const upstream = (name) => import(new URL(`${name}-kitchen-sink/variants.ts`, source))
const [avatar, progress, slider] = await Promise.all([
  upstream("avatar"),
  upstream("progress"),
  upstream("slider"),
])

const data = {
  avatar: avatar.variants.map((variant) => ({
    ...variant,
    people: variant.people.map((person, index) => ({
      ...person,
      src: avatar.initialSource(variant, person, index),
      arrivesWith: avatar.images[person.image],
    })),
  })),
  avatarSources: avatar.sourceControls,
  progress: progress.variants.map((variant) => ({
    ...variant,
    options: { ...variant.options, format: progress.formats[variant.format] },
  })),
  slider: slider.variants.map((variant) => ({
    ...variant,
    options: { ...variant.options, format: slider.formats[variant.format] },
    displayLabels: Array.from({ length: slider.thumbsOf(variant) }, (_, index) =>
      slider.thumbLabel(variant, index),
    ),
  })),
}

await writeFile(target, `${JSON.stringify(data, null, 2)}\n`)
