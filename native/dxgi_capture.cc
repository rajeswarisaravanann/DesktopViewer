#include "dxgi_capture_wrapper.h"
#include <d3d11.h>
#include <dxgi1_2.h>
#include <vector>
#include <memory>
#include <atomic>
#include <thread>
#include <mutex>
#include <condition_variable>
#include <windows.h>
#include <wrl/client.h>

using Microsoft::WRL::ComPtr;

class DxgiCapture {
public:
  DxgiCapture() = default;
  ~DxgiCapture() { stop(); }

  std::vector<MonitorInfo> getMonitors() {
    std::vector<MonitorInfo> monitors;
    ComPtr<IDXGIFactory1> factory;
    if (FAILED(CreateDXGIFactory1(__uuidof(IDXGIFactory1), reinterpret_cast<void**>(factory.GetAddressOf())))) {
      return monitors;
    }

    UINT index = 0;
    ComPtr<IDXGIAdapter1> adapter;
    while (factory->EnumAdapters1(index++, adapter.ReleaseAndGetAddressOf()) != DXGI_ERROR_NOT_FOUND) {
      UINT outputIndex = 0;
      ComPtr<IDXGIOutput> output;
      while (adapter->EnumOutputs(outputIndex++, output.ReleaseAndGetAddressOf()) != DXGI_ERROR_NOT_FOUND) {
        DXGI_OUTPUT_DESC desc;
        if (SUCCEEDED(output->GetDesc(&desc))) {
          monitors.push_back({ std::wstring(desc.DeviceName), outputIndex - 1 });
        }
      }
    }
    return monitors;
  }

  bool start(const std::wstring& deviceName) {
    std::lock_guard<std::mutex> lock(mutex_);
    if (running_) {
      return true;
    }

    if (FAILED(D3D11CreateDevice(nullptr, D3D_DRIVER_TYPE_HARDWARE, nullptr, D3D11_CREATE_DEVICE_BGRA_SUPPORT,
      nullptr, 0, D3D11_SDK_VERSION, device_.GetAddressOf(), nullptr, context_.GetAddressOf()))) {
      return false;
    }

    ComPtr<IDXGIDevice> dxgiDevice;
    if (FAILED(device_->QueryInterface(__uuidof(IDXGIDevice), reinterpret_cast<void**>(dxgiDevice.GetAddressOf())))) {
      return false;
    }

    ComPtr<IDXGIAdapter> adapter;
    if (FAILED(dxgiDevice->GetAdapter(adapter.GetAddressOf()))) {
      return false;
    }

    ComPtr<IDXGIOutput> output;
    if (!findOutputByName(adapter.Get(), deviceName.c_str(), output)) {
      return false;
    }

    ComPtr<IDXGIOutput1> output1;
    if (FAILED(output.As(&output1))) {
      return false;
    }

    if (FAILED(output1->DuplicateOutput(device_.Get(), deskDupl_.GetAddressOf()))) {
      return false;
    }

    running_ = true;
    captureThread_ = std::thread([this] { captureLoop(); });
    return true;
  }

  void stop() {
    {
      std::lock_guard<std::mutex> lock(mutex_);
      if (!running_) return;
      running_ = false;
    }

    if (captureThread_.joinable()) {
      captureThread_.join();
    }
    deskDupl_.Reset();
    context_.Reset();
    device_.Reset();
  }

  void setFrameCallback(FrameCallback callback, void* data) {
    std::lock_guard<std::mutex> lock(mutex_);
    callback_ = callback;
    callbackData_ = data;
  }

private:
  bool findOutputByName(IDXGIAdapter* adapter, const wchar_t* deviceName, ComPtr<IDXGIOutput>& output) {
    UINT outputIndex = 0;
    ComPtr<IDXGIOutput> currentOutput;
    while (adapter->EnumOutputs(outputIndex++, currentOutput.ReleaseAndGetAddressOf()) != DXGI_ERROR_NOT_FOUND) {
      DXGI_OUTPUT_DESC desc;
      if (SUCCEEDED(currentOutput->GetDesc(&desc))) {
        if (wcscmp(desc.DeviceName, deviceName) == 0) {
          output = currentOutput;
          return true;
        }
      }
    }
    return false;
  }

  void captureLoop() {
    while (true) {
      {
        std::lock_guard<std::mutex> lock(mutex_);
        if (!running_) break;
      }

      DXGI_OUTDUPL_FRAME_INFO frameInfo;
      ComPtr<IDXGIResource> desktopResource;
      HRESULT hr = deskDupl_->AcquireNextFrame(500, &frameInfo, desktopResource.GetAddressOf());
      if (FAILED(hr)) {
        if (hr == DXGI_ERROR_WAIT_TIMEOUT) continue;
        break;
      }

      ComPtr<ID3D11Texture2D> acquiredTexture;
      if (FAILED(desktopResource->QueryInterface(__uuidof(ID3D11Texture2D), reinterpret_cast<void**>(acquiredTexture.GetAddressOf())))) {
        deskDupl_->ReleaseFrame();
        continue;
      }

      D3D11_TEXTURE2D_DESC desc;
      acquiredTexture->GetDesc(&desc);
      D3D11_TEXTURE2D_DESC stagingDesc = desc;
      stagingDesc.Usage = D3D11_USAGE_STAGING;
      stagingDesc.BindFlags = 0;
      stagingDesc.CPUAccessFlags = D3D11_CPU_ACCESS_READ;
      stagingDesc.MiscFlags = 0;

      ComPtr<ID3D11Texture2D> stagingTexture;
      if (FAILED(device_->CreateTexture2D(&stagingDesc, nullptr, stagingTexture.GetAddressOf()))) {
        deskDupl_->ReleaseFrame();
        continue;
      }

      context_->CopyResource(stagingTexture.Get(), acquiredTexture.Get());

      D3D11_MAPPED_SUBRESOURCE mapped;
      if (FAILED(context_->Map(stagingTexture.Get(), 0, D3D11_MAP_READ, 0, &mapped))) {
        deskDupl_->ReleaseFrame();
        continue;
      }

      if (callback_) {
        callback_(mapped.pData, desc.Width, desc.Height, mapped.RowPitch, callbackData_);
      }

      context_->Unmap(stagingTexture.Get(), 0);
      deskDupl_->ReleaseFrame();
    }
  }

  ComPtr<ID3D11Device> device_;
  ComPtr<ID3D11DeviceContext> context_;
  ComPtr<IDXGIOutputDuplication> deskDupl_;
  std::thread captureThread_;
  std::mutex mutex_;
  bool running_ = false;
  FrameCallback callback_ = nullptr;
  void* callbackData_ = nullptr;
};

static std::unique_ptr<DxgiCapture> g_dxgiCapture;

const std::vector<MonitorInfo> defaultMonitors = {};

std::vector<MonitorInfo> getMonitorsWrapped() {
  if (!g_dxgiCapture) {
    g_dxgiCapture = std::make_unique<DxgiCapture>();
  }
  return g_dxgiCapture->getMonitors();
}

void startCaptureWrapped(const std::wstring& deviceName) {
  if (!g_dxgiCapture) {
    g_dxgiCapture = std::make_unique<DxgiCapture>();
  }
  g_dxgiCapture->start(deviceName);
}

void stopCaptureWrapped() {
  if (g_dxgiCapture) {
    g_dxgiCapture->stop();
  }
}

void setFrameCallbackWrapped(FrameCallback callback, void* data) {
  if (!g_dxgiCapture) {
    g_dxgiCapture = std::make_unique<DxgiCapture>();
  }
  g_dxgiCapture->setFrameCallback(callback, data);
}
