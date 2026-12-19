import type { AppBackendInit } from '../../backend'

const init: AppBackendInit = (appManager) => {
  appManager.registerFileAccess(({ action, user, file }) => {
    if (action === 'store') {
      // @ts-expect-error - a file that isn't stored yet has no uploader
      return file.uploadedBy === user.id
    }
    return file.uploadedBy === user.id
  })

  // @ts-expect-error - the check answers yes or no, not a file
  appManager.registerFileAccess(({ file }) => file)

  // @ts-expect-error - there is no 'list' action
  appManager.registerFileAccess(({ action }) => action === 'list')
}

void init
