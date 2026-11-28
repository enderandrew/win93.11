import { FileSystemError } from "./FileSystemError.js"
import { Locator } from "../../lib/class/Locator.js"

// Change metadata only after destination bytes are committed. On a failed
// index transaction, restore the previous in-memory entry before retrying
// persistence. If rollback itself fails, retain both sets of bytes: an orphan
// is safer than deleting data referenced by a possibly committed index.
export async function commitInode(
  index, filename, inode, previous, discard, options,
) {
  // A rename, delete, or overlapping write may have happened while the new
  // data was being staged. Do not publish over a changed descriptor.
  if (index.get(filename) !== previous) {
    await discard?.()
    throw new FileSystemError(FileSystemError.EBUSY, filename)
  }
  try {
    if (inode === undefined) await index.delete(filename, options)
    else await index.set(filename, inode, options)
  } catch (err) {
    if (index.get(filename) === inode) {
      if (previous === undefined) Locator.prototype.delete.call(index, filename)
      else Locator.prototype.set.call(index, filename, previous)
      try {
        await index.save?.()
      } catch (rollbackError) {
        console.warn("Could not restore file index; retaining staged data", rollbackError)
        throw err
      }
    } else if (index.get(filename) !== previous) {
      // Another mutation has won. Do not discard bytes that may still be used.
      throw err
    }
    await discard?.().catch((error) => console.warn("Could not discard staged data", error))
    throw err
  }
}

// Cleanup is deliberately best effort: a committed file must not be reported
// as a failed write simply because obsolete bytes could not be collected.
export async function discardInode(driver, id) {
  try {
    await driver.store.delete(id)
  } catch (err) {
    console.warn("Could not remove obsolete file data", err)
  }
}
