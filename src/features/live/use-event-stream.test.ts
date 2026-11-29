import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useEventStream } from "./use-event-stream";

vi.mock("@/features/auth/api", () => ({
  fetchMe: vi.fn().mockResolvedValue({}),
}));

class FakeEventSource {
  static instances: FakeEventSource[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  closed = false;
  constructor(public url: string) {
    FakeEventSource.instances.push(this);
  }
  close() {
    this.closed = true;
  }
}

beforeEach(() => {
  FakeEventSource.instances = [];
  vi.stubGlobal("EventSource", FakeEventSource);
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useEventStream", () => {
  it("stays off until enabled and has a branch", () => {
    const { result } = renderHook(() =>
      useEventStream({ branchId: null, enabled: true, onEvent: vi.fn() }),
    );
    expect(result.current).toBe("off");
    expect(FakeEventSource.instances).toHaveLength(0);
  });

  it("connects, goes live and passes events on", () => {
    const onEvent = vi.fn();
    const { result } = renderHook(() =>
      useEventStream({ branchId: "b 1", enabled: true, onEvent }),
    );
    const es = FakeEventSource.instances[0];
    expect(es.url).toBe("/api/v1/stream?branch_id=b%201");
    expect(result.current).toBe("connecting");

    act(() => es.onopen?.());
    expect(result.current).toBe("live");

    act(() =>
      es.onmessage?.({
        data: JSON.stringify({ id: "1", type: "order.confirmed" }),
      }),
    );
    act(() => es.onmessage?.({ data: "not json" }));
    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(onEvent.mock.calls[0][0].type).toBe("order.confirmed");
  });

  it("reconnects after a failure", async () => {
    const { result } = renderHook(() =>
      useEventStream({ branchId: "b1", enabled: true, onEvent: vi.fn() }),
    );
    act(() => FakeEventSource.instances[0].onerror?.());
    expect(result.current).toBe("reconnecting");
    expect(FakeEventSource.instances[0].closed).toBe(true);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });
    expect(FakeEventSource.instances).toHaveLength(2);
    act(() => FakeEventSource.instances[1].onopen?.());
    expect(result.current).toBe("live");
  });

  it("closes the stream when unmounted and does not reconnect", async () => {
    const { unmount } = renderHook(() =>
      useEventStream({ branchId: "b1", enabled: true, onEvent: vi.fn() }),
    );
    act(() => FakeEventSource.instances[0].onerror?.());
    unmount();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(40_000);
    });
    expect(FakeEventSource.instances).toHaveLength(1);
  });
});
