<template>
  <AmberCard style="max-width: 480px; width: 100%">
    <template #title>Register</template>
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
        autocomplete="new-password"
        :error="passwordError ?? undefined"
      />
      <AmberTextField
        v-model="passwordConfirmation"
        class="amber-mb-4"
        label="Confirm Password"
        type="password"
        autocomplete="new-password"
        :error="passwordConfirmationError ?? undefined"
      />

      <AmberStatusMessage
        v-if="error && !usernameError"
        variant="error"
        class="amber-mb-4"
        data-testid="form-error"
      >
        {{ error }}
      </AmberStatusMessage>

      <div class="amber-flex amber-justify-end amber-gap-2">
        <AmberButton :as="RouterLink" :to="{ name: 'login' }">Log in instead</AmberButton>
        <AmberButton type="submit" variant="primary" :loading="loading" :disabled="loading">
          Register
        </AmberButton>
      </div>
    </form>
  </AmberCard>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { AmberButton, AmberCard, AmberStatusMessage, AmberTextField } from '@amber-hub/ui'
import { useRegister } from '../../composables/useRegister'

const router = useRouter()

const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,30}$/
const MIN_PASSWORD_LENGTH = 8

const username = ref('')
const password = ref('')
const passwordConfirmation = ref('')

const usernameError = ref<string | null>(null)
const passwordError = ref<string | null>(null)
const passwordConfirmationError = ref<string | null>(null)

const { loading, error, errorCode, success, submit } = useRegister()

function validate(): boolean {
  usernameError.value = null
  passwordError.value = null
  passwordConfirmationError.value = null
  let valid = true

  if (!username.value) {
    usernameError.value = 'Username is required'
    valid = false
  } else if (!USERNAME_PATTERN.test(username.value)) {
    usernameError.value =
      'Username must be 3-30 characters and contain only letters, numbers, and underscores'
    valid = false
  }

  if (!password.value) {
    passwordError.value = 'Password is required'
    valid = false
  } else if (password.value.length < MIN_PASSWORD_LENGTH) {
    passwordError.value = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
    valid = false
  }

  if (!passwordConfirmation.value) {
    passwordConfirmationError.value = 'Password confirmation is required'
    valid = false
  } else if (password.value !== passwordConfirmation.value) {
    passwordConfirmationError.value = 'Passwords do not match'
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
    return
  }

  if (errorCode.value === 'USERNAME_TAKEN') {
    usernameError.value = error.value
  }
}
</script>
