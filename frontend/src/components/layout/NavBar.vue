<template>
  <AmberTopBar app-name="Amber Hub">
    <template #end>
      <AmberMenu>
        <template #trigger="{ props: triggerProps }">
          <AmberButton :leading-icon="User" icon-only-on-phone v-bind="triggerProps">
            Hello, {{ authStore.username }}
          </AmberButton>
        </template>
        <AmberMenuItem @select="router.push({ name: 'settings-api-key' })">Settings</AmberMenuItem>
        <AmberMenuItem @select="logout">Logout</AmberMenuItem>
      </AmberMenu>
    </template>
  </AmberTopBar>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import { AmberButton, AmberMenu, AmberMenuItem, AmberTopBar } from '@amber-hub/ui'
import { User } from '@amber-hub/ui/icons'
import { useAuthStore } from '../../stores/authStore'
import { useLogout } from '../../composables/useLogout'

const router = useRouter()
const authStore = useAuthStore()
const { logout } = useLogout()
</script>
