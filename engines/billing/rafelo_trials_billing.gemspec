require_relative "lib/rafelo_trials/billing/version"

Gem::Specification.new do |spec|
  spec.name = "rafelo_trials_billing"
  spec.version = RafeloTrials::Billing::VERSION
  spec.authors = [ "RafeloTrials" ]
  spec.summary = "The billing product module of RafeloTrials"
  spec.description = "The billing product module of RafeloTrials."
  spec.files = Dir["lib/**/*", "app/**/*", "config/**/*", "db/**/*", "package.yml"]
  spec.require_paths = [ "lib" ]
end
