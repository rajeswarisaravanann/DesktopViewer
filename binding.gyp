{
  "targets": [
    {
      "target_name": "dxgi_capture",
      "sources": [
        "native/dxgi_capture.cc",
        "native/dxgi_capture_wrapper.cc"
      ],
      "include_dirs": [
        "<!(node -p \"require('node-addon-api').include\")"
      ],
      "dependencies": [
        "<!(node -p \"require('node-addon-api').gyp\")"
      ],
      "cflags_cc": ["/std:c++17"],
      "msvs_settings": {
        "VCCLCompilerTool": {
          "ExceptionHandling": 1,
          "AdditionalOptions": ["/EHsc", "/W3"],
          "WarningLevel": 3
        },
        "VCLinkerTool": {
          "GenerateDebugInformation": "true"
        }
      },
      "defines": ["NAPI_DISABLE_CPP_EXCEPTIONS=1"],
      "conditions": [
        ["OS=='win'", {
          "libraries": [
            "dxgi.lib",
            "d3d11.lib",
            "d3d12.lib",
            "ole32.lib",
            "uuid.lib"
          ],
          "msvs_settings": {
            "VCLinkerTool": {
              "SubSystem": 1
            }
          }
        }]
      ]
    }
  ]
}
