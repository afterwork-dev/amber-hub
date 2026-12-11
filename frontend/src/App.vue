<template>
  <AmberToastHost>
    <AmberConfirmHost>
      <router-view />
    </AmberConfirmHost>
  </AmberToastHost>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { AmberConfirmHost, AmberToastHost } from '@amber-hub/ui'
import { useSessionGuard } from './composables/useSessionGuard'

const { checkSession } = useSessionGuard()

onMounted(() => {
  checkSession()
})
</script>
