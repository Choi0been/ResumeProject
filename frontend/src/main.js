import { createApp, h } from "vue";
import { createPinia } from "pinia";
import { createRouter, createWebHashHistory, RouterView } from "vue-router";
import { useProfile } from "./store";
import "pretendard/dist/web/static/pretendard.css";
import "./style.css";
import App from "./App.vue";
import Login from "./Login.vue";

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    ...["/", "/letter", "/portfolio"].map((path) => ({ path, component: App })),
    { path: "/login", component: Login },
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
});
router.beforeEach((to) => {
  const { logged } = useProfile();
  if (!logged && to.path !== "/login") return "/login";
  if (logged && to.path === "/login") return "/";
});
createApp({ render: () => h(RouterView) })
  .use(createPinia())
  .use(router)
  .mount("#app");
