Pod::Spec.new do |s|
  s.name           = 'LabreScrollEdge'
  s.version        = '0.0.0'
  s.summary        = 'Turns off iOS 26 scroll edge effects for a wrapped scroll view'
  s.description    = 'Turns off iOS 26 scroll edge effects for a wrapped scroll view'
  s.license        = 'UNLICENSED'
  s.author         = 'Labre'
  s.homepage       = 'https://labre.app'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
