import { defineStore } from "pinia";
import { emptyProfile, groups } from "./model";

const api = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/$/, "");
const standalone = import.meta.env.PROD && !import.meta.env.VITE_API_BASE_URL;
const tokenKey = "aljaldak.token";

export async function request(path, data) {
  const isDraft = path === "draft";
  const isAuth = path.startsWith("auth/");
  const store = useProfile();
  if (standalone) throw Error("이 기능은 Spring Boot 서버 연결이 필요합니다.");
  const token = store.token;
  const signal = AbortSignal.timeout(isDraft ? 75000 : 10000);
  try {
    const res = await fetch(api + "/" + path, {
      method: data ? (path === "profile" ? "PUT" : "POST") : "GET",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify(data),
      signal,
    });
    if (res.status === 401 && token && token === store.token) {
      store.clear();
      location.hash = "/login";
      throw Error("로그인이 만료되었습니다. 다시 로그인해 주세요.");
    }
    if (!res.ok) {
      const result = await res.json().catch(() => null);
      throw Error(
        result?.error ||
          (isAuth
            ? "계정 요청을 처리하지 못했습니다."
            : "서버 요청에 실패했습니다."),
      );
    }
    if (token !== store.token) throw Error("로그인 상태가 변경되었습니다.");
    if (path === "auth/logout") return;
    return await res.json();
  } catch (error) {
    if (signal.aborted)
      throw Error(
        isDraft
          ? "초안 생성 시간이 초과되었습니다. 다시 시도해 주세요."
          : "저장 서버의 응답 시간이 초과되었습니다. 다시 시도해 주세요.",
      );
    if (error instanceof SyntaxError || error instanceof TypeError)
      throw Error("백엔드 서버 연결을 확인해 주세요.");
    throw error;
  }
}

export const useProfile = defineStore("profile", {
  state: () => ({
    token: standalone ? null : sessionStorage.getItem(tokenKey),
    browserOnly: standalone,
    data: null,
    loadError: "",
  }),
  getters: { logged: (state) => state.browserOnly || Boolean(state.token) },
  actions: {
    clear() {
      sessionStorage.removeItem(tokenKey);
      this.token = null;
      this.data = null;
      this.loadError = "";
    },
    async authenticate(mode, credentials) {
      const { token } = await request("auth/" + mode, credentials);
      if (!token) throw Error("로그인 응답을 확인해 주세요.");
      this.token = token;
      sessionStorage.setItem(tokenKey, token);
    },
    async logout() {
      try {
        await request("auth/logout", {});
      } finally {
        this.clear();
      }
    },
    async loadProfile() {
      if (this.data || !this.logged) return;
      this.loadError = "";
      try {
        if (standalone) {
          const key = (localStorage.demoKey ||= crypto.randomUUID());
          this.data =
            JSON.parse(localStorage.getItem("aljaldak.profile." + key)) ??
            structuredClone(emptyProfile);
        } else this.data = await request("profile");
        // 기존 브라우저 저장 데이터에는 근무 경력 배열이 없다.
        while (this.data.rows.length < groups.length) this.data.rows.push([]);
      } catch (e) {
        this.loadError = e.message;
      }
    },
    async saveProfile(data) {
      if (standalone) {
        localStorage.setItem(
          "aljaldak.profile." + localStorage.demoKey,
          JSON.stringify(data),
        );
        this.data = data;
      } else this.data = await request("profile", data);
    },
  },
});
