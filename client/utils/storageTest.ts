// Storage testing utility to debug localStorage quota issues

export const testStorageCapacity = () => {
  console.log("🧪 Testing localStorage capacity...");

  // Get current usage
  let used = 0;
  const allKeys = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key) {
      const data = localStorage.getItem(key);
      if (data) {
        used += data.length + key.length;
        allKeys.push({
          key,
          size: `${(data.length / 1024).toFixed(1)}KB`,
          isFile: key.startsWith("challengeHub_file_"),
        });
      }
    }
  }

  console.log("📊 Current localStorage usage:", {
    totalUsed: `${(used / 1024 / 1024).toFixed(2)}MB`,
    itemCount: allKeys.length,
    fileCount: allKeys.filter((item) => item.isFile).length,
  });

  // Show largest files
  const largeFiles = allKeys
    .filter((item) => item.isFile)
    .sort((a, b) => parseFloat(b.size) - parseFloat(a.size))
    .slice(0, 5);

  if (largeFiles.length > 0) {
    console.log("📁 Largest files:", largeFiles);
  }

  // Test remaining capacity
  try {
    const testKey = "storage_test_key";
    const testData = "x".repeat(1024 * 1024); // 1MB test
    localStorage.setItem(testKey, testData);
    localStorage.removeItem(testKey);
    console.log("✅ Storage test passed - at least 1MB available");
  } catch (error) {
    console.warn("⚠️ Storage test failed - less than 1MB available");
  }

  return {
    usedMB: used / 1024 / 1024,
    itemCount: allKeys.length,
    fileCount: allKeys.filter((item) => item.isFile).length,
    largestFiles: largeFiles,
  };
};

export const cleanupOldFiles = (keepCount = 3) => {
  console.log(`🧹 Cleaning up old files, keeping ${keepCount} most recent...`);

  const fileKeys = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith("challengeHub_file_")) {
      fileKeys.push(key);
    }
  }

  // Sort by timestamp (extract from key pattern)
  fileKeys.sort((a, b) => {
    const extractTimestamp = (key: string) => {
      const match = key.match(/-(\d+)(?:-|$)/);
      return match ? parseInt(match[1]) : 0;
    };
    return extractTimestamp(b) - extractTimestamp(a); // Newest first
  });

  const toRemove = fileKeys.slice(keepCount);
  let freedSpace = 0;

  toRemove.forEach((key) => {
    const data = localStorage.getItem(key);
    if (data) {
      freedSpace += data.length;
      localStorage.removeItem(key);
    }
  });

  console.log(
    `✅ Cleanup complete: removed ${toRemove.length} files, freed ${(freedSpace / 1024 / 1024).toFixed(2)}MB`,
  );

  return { removed: toRemove.length, freedSpace };
};

// Add to window for easy debugging
if (typeof window !== "undefined") {
  (window as any).storageDebug = {
    test: testStorageCapacity,
    cleanup: cleanupOldFiles,
    clearAll: () => {
      const fileKeys = [];
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith("challengeHub_file_")) {
          fileKeys.push(key);
        }
      }
      fileKeys.forEach((key) => localStorage.removeItem(key));
      console.log(`🗑️ Cleared all ${fileKeys.length} file entries`);
    },
  };

  console.log(
    "🔧 Storage debug tools available: window.storageDebug.test(), .cleanup(), .clearAll()",
  );
}
