Pod::Spec.new do |s|
  s.name = 'LocalReminders'
  s.version = '1.0.0'
  s.summary = 'Reminders that keep to the time on the clock after a flight'
  s.author = 'Oddquest'
  s.homepage = 'https://eneff.com/oddquest'
  s.license = 'UNLICENSED'
  s.source = { git: '' }
  s.platforms = { ios: '16.4' }
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
end
