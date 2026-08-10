"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { createLocalAdapter, createNullAdapter } from "@/lib/storage/local";

import { createAppStore, type AppState, type AppStore } from "./store";

const StoreContext = createContext<AppStore | null>(null);

/**
 * Instantánea usada durante el renderizado en servidor.
 *
 * Se crea una sola vez y nunca cambia: `useSyncExternalStore` exige que
 * `getServerSnapshot` devuelva siempre la misma referencia o React entra en un
 * bucle de renderizado.
 */
let serverStore: AppStore | null = null;

function getServerStore(): AppStore {
  serverStore ??= createAppStore(createNullAdapter());
  return serverStore;
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  // Inicializador perezoso de `useState`: se ejecuta una sola vez y, a
  // diferencia de una ref, el valor puede leerse durante el render sin
  // saltarse las reglas de React.
  const [store] = useState<AppStore>(() =>
    typeof window === "undefined"
      ? getServerStore()
      : createAppStore(createLocalAdapter()),
  );

  useEffect(() => {
    // La hidratación ocurre después del primer render para que el HTML del
    // servidor y el del cliente coincidan: leer localStorage durante el render
    // provocaría un desajuste de hidratación.
    store.hydrate(Date.now());
    return () => {
      store.destroy();
    };
  }, [store]);

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore(): AppStore {
  const store = useContext(StoreContext);
  if (store === null) {
    throw new Error("useStore debe usarse dentro de <AppStoreProvider>");
  }
  return store;
}

/**
 * Suscribe un componente a una porción del estado.
 *
 * El selector debe devolver un primitivo o una referencia estable. Devolver un
 * objeto nuevo en cada llamada haría que React considerase que el estado cambia
 * en cada render.
 */
export function useAppSelector<T>(selector: (state: AppState) => T): T {
  const store = useStore();

  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.getState()),
    () => selector(getServerStore().getState()),
  );
}

/** Acceso a las acciones sin suscribirse a ningún cambio de estado. */
export function useActions(): AppStore {
  return useStore();
}
