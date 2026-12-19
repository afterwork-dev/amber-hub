import type { AppMount } from '../../frontend'

const usesNavigation: AppMount = (root, context) => {
  void root
  const stop: () => void = context.onPathChange((path: string) => void path)
  context.navigate('/n/42')
  context.navigate('/', { replace: true })
  stop()

  // @ts-expect-error - path is read-only: the Hub owns it, apps move it with navigate()
  context.path = '/elsewhere'
  // @ts-expect-error - navigate takes a path string, not a route object
  context.navigate({ name: 'note' })
  // @ts-expect-error - the only option is `replace`
  context.navigate('/n/42', { state: {} })
}

void usesNavigation
