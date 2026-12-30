export interface AppManifest {
  id: string
  displayName: string
  version: string
  section?: string
  frontend?: { entry: string }
  backend?: { entry: string }
}

export interface AppUploadResult {
  appId: string
  displayName: string
}
