<template>
  <AmberCard style="max-width: 480px; width: 100%">
    <template #title>Login</template>
    <form @submit.prevent="handleSubmit">
      <AmberTextField
        v-model="username"
        class="amber-mb-4"
        label="Username"
        autocomplete="username"
        :error="usernameError ?? undefined"
      />
      <AmberTextField
        v-model="password"
        class="amber-mb-4"
        label="Password"
        type="password"
        autocomplete="current-password"
        :error="passwordError ?? undefined"
      />

      <AmberStatusMessage v-if="error" variant="error" class="amber-mb-4" data-testid="form-error">
        {{ error }}
      </AmberStatusMessage>

      <div class="amber-flex amber-justify-end amber-gap-2">
        <AmberButton :as="RouterLink" :to="{ name: 'register' }">Create an account</AmberButton>
        <AmberButton type="submit" variant="primary" :loading="loading"> Login </AmberButton>
      </div>
    </form>
  </AmberCard>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { AmberButton, AmberCard, AmberStatusMessage, AmberTextField } from '@amber-hub/ui'
import { useLogin } from '../../composables/useLogin'

const router = useRouter()

const username = ref('')
const password = ref('')

const usernameError = ref<string | null>(null)
const passwordError = ref<string | null>(null)

const { loading, error, success, submit } = useLogin()

function validate(): boolean {
  usernameError.value = null
  passwordError.value = null
  let valid = true

  if (!username.value) {
    usernameError.value = 'Username is required'
    valid = false
  }

  if (!password.value) {
    passwordError.value = 'Password is required'
    valid = false
  }

  return valid
}

async function handleSubmit(): Promise<void> {
  if (!validate()) {
    return
  }

  await submit(username.value, password.value)

  if (success.value) {
    router.push({ name: 'dashboard' })
  }
}
</script>
