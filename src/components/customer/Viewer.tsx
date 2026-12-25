"use client";
import { createContext, useContext } from "react";

export type Viewer = { id: string; name: string } | null;

const ViewerCtx = createContext<Viewer>(null);
export const ViewerProvider = ViewerCtx.Provider;

/** The logged-in customer, or null for a guest. */
export const useViewer = () => useContext(ViewerCtx);
