"use client";

import { DEFAULT_BLANKO, getDaftarBlanko, type DaftarBlanko } from "./blanko";
import { createCachedStore, useCachedStore } from "./cached-store";
import { DEFAULT_SETTINGS } from "./defaults";
import { getFormFields, getSiteSettings } from "./data";
import { isFirebaseConfigured } from "./firebase";
import { DEFAULT_STRUKTUR, getStrukturPengurus } from "./pengurus";
import type { FormField, SiteSettings, StrukturPengurus } from "./types";

const settingsStore = createCachedStore<SiteSettings>(getSiteSettings, () => DEFAULT_SETTINGS);
const fieldsStore = createCachedStore<FormField[]>(getFormFields);
const strukturStore = createCachedStore<StrukturPengurus>(getStrukturPengurus, () => DEFAULT_STRUKTUR);
const blankoStore = createCachedStore<DaftarBlanko>(getDaftarBlanko, () => DEFAULT_BLANKO);

export function clearConfigCache() {
  settingsStore.clear();
  fieldsStore.clear();
  strukturStore.clear();
  blankoStore.clear();
}

export function useSiteSettings() {
  const { value, error } = useCachedStore(settingsStore, DEFAULT_SETTINGS);
  return { settings: value, error };
}

export function useFormFields() {
  const { value, error } = useCachedStore(fieldsStore);
  return { fields: value, error: isFirebaseConfigured ? error : "Firebase belum dikonfigurasi." };
}

export function useStrukturPengurus() {
  return useCachedStore(strukturStore, DEFAULT_STRUKTUR).value;
}

/** Daftar blanko kartu per angkatan; `null` selama masih dimuat. */
export function useDaftarBlanko() {
  return useCachedStore(blankoStore, DEFAULT_BLANKO).value;
}
