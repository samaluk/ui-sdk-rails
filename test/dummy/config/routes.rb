# frozen_string_literal: true

Rails.application.routes.draw do
  root "fixtures#show"
  get "docs-examples/:id", to: "docs_examples#show"
  get "lifecycle", to: "playground#lifecycle"
  get "lifecycle/elsewhere", to: "playground#elsewhere", as: :elsewhere
  get "lifecycle/frame/:version", to: "playground#frame", as: :lifecycle_frame
  post "lifecycle/stream/:operation", to: "playground#stream", as: :lifecycle_stream
  post "lifecycle/part/:operation", to: "playground#part", as: :lifecycle_part
  post "lifecycle/morph", to: "playground#morph", as: :lifecycle_morph
  get "forms", to: "playground#form"
  post "forms", to: "playground#submit_form"
  get "forms/submission", to: "playground#submission", as: :form_submission
  get "tear", to: "tear#show", as: :tear
  get "tear/elsewhere", to: "tear#elsewhere", as: :tear_elsewhere
  get "tear/frame/:version", to: "tear#frame", as: :tear_frame
  get "tear/stream/:operation", to: "tear#stream", as: :tear_stream
end
