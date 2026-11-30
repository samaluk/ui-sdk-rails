# frozen_string_literal: true

class SettingsForm
  include ActiveModel::Model

  class Profile
    include ActiveModel::Model

    attr_accessor :channels
  end

  attr_accessor :name, :enabled, :locked, :profile

  validates :name, presence: true, exclusion: { in: ["Reserved"], message: "is already taken" }

  def self.initial
    new(name: "Taylor", enabled: true, locked: true, profile: Profile.new(channels: ["email"]))
  end

  def profile_attributes=(values)
    self.profile = Profile.new(channels: Array(values[:channels]))
  end
end
