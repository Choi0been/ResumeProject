<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useProfile } from "./store";
import Bird from "./Bird.vue";

const router = useRouter(),
  store = useProfile();
const signup = ref(false),
  email = ref(""),
  password = ref(""),
  name = ref(""),
  error = ref(""),
  busy = ref(false);

function switchMode() {
  signup.value = !signup.value;
  password.value = "";
  error.value = "";
}

async function submit() {
  if (busy.value) return;
  if (new TextEncoder().encode(password.value).length > 72) {
    error.value = "비밀번호는 72바이트까지 입력할 수 있습니다.";
    return;
  }
  busy.value = true;
  error.value = "";
  try {
    await store.authenticate(signup.value ? "signup" : "login", {
      email: email.value,
      password: password.value,
      ...(signup.value ? { name: name.value } : {}),
    });
    password.value = "";
    await router.replace("/");
  } catch (e) {
    error.value = e.message;
  } finally {
    busy.value = false;
  }
}
</script>
<template>
  <main class="auth">
    <form class="panel" @submit.prevent="submit">
      <div class="brand"><Bird />알잘닭</div>
      <h1>{{ signup ? "회원가입" : "로그인" }}</h1>
      <p>
        {{
          signup
            ? "이력과 자기소개서를 저장할 계정을 만드세요."
            : "저장한 이력과 자기소개서를 이어서 작성하세요."
        }}
      </p>
      <label v-if="signup"
        >이름<input
          v-model.trim="name"
          autocomplete="name"
          required
          maxlength="20"
          placeholder="이름을 입력하세요"
      /></label>
      <label
        >이메일<input
          v-model.trim="email"
          type="email"
          autocomplete="email"
          required
          maxlength="254"
          placeholder="name@example.com"
      /></label>
      <label
        >비밀번호<input
          v-model="password"
          type="password"
          :autocomplete="signup ? 'new-password' : 'current-password'"
          required
          minlength="8"
          maxlength="72"
          placeholder="8자 이상"
      /></label>
      <p role="alert" v-if="error">{{ error }}</p>
      <button type="submit" class="primary" :disabled="busy">
        {{ busy ? "처리 중…" : signup ? "회원가입" : "로그인" }}
      </button>
      <button type="button" :disabled="busy" @click="switchMode">
        {{ signup ? "로그인으로 돌아가기" : "회원가입" }}
      </button>
    </form>
  </main>
</template>
<style scoped>
.auth {
  display: grid;
  place-items: center;
  min-height: 100dvh;
  padding: 24px;
  background: linear-gradient(145deg, #eef4ff, #f8faff);
}
.panel {
  width: min(430px, 100%);
  padding: clamp(20px, 5vw, 36px);
}
.brand {
  display: flex;
  align-items: center;
  margin-bottom: 28px;
}
h1 {
  font-size: 27px;
}
p {
  font-size: 15px;
}
button {
  width: 100%;
  margin-top: 12px;
  color: #345daa;
}
button.primary {
  margin-top: 26px;
  color: white;
  height: 46px;
}
[role="alert"] {
  color: #b52c35;
}
</style>
