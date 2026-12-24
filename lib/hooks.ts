"use client";

import { createCachedStore, useCachedStore } from "./cached-store";
import { DEFAULT_SETTINGS } from "./defaults";
import { getFormFields, getSiteSettings } from "./data";
import { isFirebaseConfigured } from "./firebase";
import { DEFAULT_STRUKTUR, getStrukturPengurus } from "./pengurus";
import type { FormField, SiteSettings, StrukturPengurus } from "./types";

const settingsStore = createCachedStore<SiteSettings>(getSiteSettings, () => DEFAULT_SETTINGS);
const fieldsStore = createCachedStore<FormField[]>(getFormFields);
const strukturStore = createCachedStore<StrukturPengurus>(getStrukturPengurus, () => DEFAULT_STRUKTUR);

export function clearConfigCache() {
  settingsStore.clear();
  fieldsStore.clear();
  strukturStore.clear();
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
