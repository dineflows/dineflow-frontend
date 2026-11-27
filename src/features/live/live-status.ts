import { createContext, useContext } from "react";

export type StreamStatus = "off" | "connecting" | "live" | "reconnecting";

export const LiveStatusContext = createContext<StreamStatus>("off");

export const useLiveStatus = () => useContext(LiveStatusContext);
