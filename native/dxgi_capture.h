#pragma once

#include <cstdint>
#include <string>
#include <functional>

struct MonitorInfo {
  std::wstring name;
  std::wstring deviceName;
  uint32_t outputIndex;
};

using FrameCallback = void(*)(const void* data, uint32_t width, uint32_t height, uint32_t stride, void* callbackData);

std::vector<MonitorInfo> getMonitorsWrapped();
void startCaptureWrapped(const std::wstring& deviceName);
void stopCaptureWrapped();
void setFrameCallbackWrapped(FrameCallback callback, void* data);
