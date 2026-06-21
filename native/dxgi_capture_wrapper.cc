#include <napi.h>
#include "dxgi_capture.h"
#include <codecvt>
#include <memory>
#include <mutex>

static Napi::ThreadSafeFunction tsfn;
static std::mutex tsfnMutex;

struct FrameData {
  std::vector<uint8_t> pixels;
  uint32_t width;
  uint32_t height;
  uint32_t stride;
};

std::wstring stringToWstring(const std::string& value) {
  std::wstring_convert<std::codecvt_utf8_utf16<wchar_t>> converter;
  return converter.from_bytes(value);
}

std::string wstringToString(const std::wstring& value) {
  std::wstring_convert<std::codecvt_utf8_utf16<wchar_t>> converter;
  return converter.to_bytes(value);
}

Napi::Value GetMonitors(const Napi::CallbackInfo& info) {
  Napi::Env env = info.Env();
  std::vector<MonitorInfo> monitors = getMonitorsWrapped();
  Napi::Array result = Napi::Array::New(env, monitors.size());

  for (size_t i = 0; i < monitors.size(); ++i) {
    Napi::Object monitorObject = Napi::Object::New(env);
    monitorObject.Set("name", Napi::String::New(env, wstringToString(monitors[i].name)));
    monitorObject.Set("deviceName", Napi::String::New(env, wstringToString(monitors[i].deviceName)));
    monitorObject.Set("outputIndex", Napi::Number::New(env, monitors[i].outputIndex));
    result.Set(i, monitorObject);
  }

  return result;
}

Napi::Value StartCapture(const Napi::CallbackInfo& info) {
  Napi::Env env = info.Env();
  if (info.Length() < 1 || !info[0].IsString()) {
    Napi::TypeError::New(env, "Expected device name string").ThrowAsJavaScriptException();
    return env.Null();
  }
  auto deviceName = stringToWstring(info[0].As<Napi::String>().Utf8Value());
  startCaptureWrapped(deviceName);
  return env.Null();
}

Napi::Value StopCapture(const Napi::CallbackInfo& info) {
  stopCaptureWrapped();
  return info.Env().Null();
}

Napi::Value OnFrame(const Napi::CallbackInfo& info) {
  Napi::Env env = info.Env();
  if (info.Length() < 1 || !info[0].IsFunction()) {
    Napi::TypeError::New(env, "Expected callback function").ThrowAsJavaScriptException();
    return env.Null();
  }

  {
    std::lock_guard<std::mutex> lock(tsfnMutex);
    if (tsfn) {
      tsfn.Release();
    }
    tsfn = Napi::ThreadSafeFunction::New(env, info[0].As<Napi::Function>(), "DXGIFrameCallback", 0, 1);
  }

  setFrameCallbackWrapped([](const void* data, uint32_t width, uint32_t height, uint32_t stride, void* callbackData) {
    auto frameData = new FrameData();
    const uint8_t* source = reinterpret_cast<const uint8_t*>(data);
    frameData->width = width;
    frameData->height = height;
    frameData->stride = stride;
    frameData->pixels.assign(source, source + static_cast<size_t>(stride) * height);

    std::lock_guard<std::mutex> lock(tsfnMutex);
    if (tsfn) {
      tsfn.BlockingCall(frameData, [](Napi::Env env, Napi::Function jsCallback, FrameData* data) {
        Napi::Object frame = Napi::Object::New(env);
        frame.Set("width", Napi::Number::New(env, data->width));
        frame.Set("height", Napi::Number::New(env, data->height));
        frame.Set("stride", Napi::Number::New(env, data->stride));
        frame.Set("buffer", Napi::Buffer<uint8_t>::Copy(env, data->pixels.data(), data->pixels.size()));
        jsCallback.Call({ frame });
        delete data;
      });
    } else {
      delete frameData;
    }
  }, nullptr);

  return env.Null();
}

Napi::Object Init(Napi::Env env, Napi::Object exports) {
  exports.Set("getMonitors", Napi::Function::New(env, GetMonitors));
  exports.Set("startCapture", Napi::Function::New(env, StartCapture));
  exports.Set("stopCapture", Napi::Function::New(env, StopCapture));
  exports.Set("onFrame", Napi::Function::New(env, OnFrame));
  return exports;
}

NODE_API_MODULE(dxgi_capture, Init);
