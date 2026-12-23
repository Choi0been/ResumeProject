<template>
  <svg
    viewBox="0 0 140 130"
    aria-hidden="true"
    fill="none"
    stroke="#172b4e"
    stroke-width="3"
    stroke-linejoin="round"
    stroke-linecap="round"
  >
    <g v-if="study">
      <path
        fill="#ffc333"
        stroke="none"
        d="M17 33q1 10 10 11-9 2-10 11-2-9-11-11 9-1 11-11M122 60q1 8 8 9-7 1-8 9-1-8-8-9 7-1 8-9"
      />
      <path stroke="#5586ff" d="M109 14v10m-5-5h10M11 73v6m-3-3h6" />
    </g>
    <g :transform="study ? 'translate(0 8)' : 'translate(-14 -18) scale(1.2)'">
      <path
        v-if="!study"
        fill="#ff624e"
        d="M48 37Q32 16 55 23Q68 0 76 24Q100 17 85 38Z"
      />
      <path fill="white" d="M27 71C26 13 110 12 111 70Q128 113 71 113T27 71Z" />
      <g v-if="study">
        <path fill="#263e70" d="M36 39V21h58v19Q65 28 36 39Z" />
        <path fill="#335287" d="M17 19 63 1l47 12-44 18Z" />
        <path stroke="#f6ad20" d="M65 16 97 20v18m-3 5 3-6 3 6" />
      </g>
      <g fill="#172b4e">
        <ellipse cx="48" cy="62" rx="2.4" ry="4" />
        <ellipse cx="81" cy="62" rx="2.4" ry="4" />
      </g>
      <path stroke="#ffada1" stroke-width="7" d="M35 73h7m45 0h7" />
      <path fill="#ffb623" d="M54 70q10-13 21 0-10 15-21 0Z" />
      <g v-if="study">
        <path
          fill="#5286ff"
          d="M20 81q22-4 47 9 26-13 48-9l-4 36q-24-1-44 6-24-8-44-6Z"
        />
        <path d="M67 90v32" />
        <path
          fill="white"
          d="M23 92c-21 1-5 32 9 15q5-11-9-15M111 92c21 1 5 32-9 15q-5-11 9-15"
        />
      </g>
    </g>
  </svg>
</template>
<script setup>
defineProps({ study: Boolean });
</script>
