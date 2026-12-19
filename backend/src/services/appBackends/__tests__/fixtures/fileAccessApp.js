export default function init(appManager) {
  // Anyone may store a small file; only the uploader may read or delete it.
  appManager.registerFileAccess(({ action, user, file }) =>
    action === 'store' ? file.size <= 10 : file.uploadedBy === user.id,
  )
}
