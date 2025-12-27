/**
 * Soul Mend - 数据存储模块
 * 使用 IndexedDB 和 LocalStorage 管理用户数据
 */

const Storage = (function() {
  const DB_NAME = 'SoulMendDB';
  const DB_VERSION = 1;
  let db = null;

  // 数据库结构
  const STORES = {
    users: { keyPath: 'id', autoIncrement: true },
    confessions: { keyPath: 'id', autoIncrement: true },
    wishes: { keyPath: 'id', autoIncrement: true },
    merits: { keyPath: 'id', autoIncrement: true },
    bookmarks: { keyPath: 'id', autoIncrement: true }
  };

  /**
   * 初始化数据库
   */
  async function init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        db = request.result;
        resolve(db);
      };

      request.onupgradeneeded = (event) => {
        const database = event.target.result;
        
        // 创建对象存储
        Object.keys(STORES).forEach(storeName => {
          if (!database.objectStoreNames.contains(storeName)) {
            const store = database.createObjectStore(storeName, STORES[storeName]);
            
            // 添加索引
            if (storeName === 'confessions' || storeName === 'wishes') {
              store.createIndex('userId', 'userId', { unique: false });
              store.createIndex('createdAt', 'createdAt', { unique: false });
            }
            if (storeName === 'merits') {
              store.createIndex('userId', 'userId', { unique: false });
              store.createIndex('type', 'type', { unique: false });
            }
          }
        });
      };
    });
  }

  /**
   * 添加记录
   */
  async function add(storeName, data) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.add({
        ...data,
        createdAt: new Date().toISOString()
      });

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * 获取单条记录
   */
  async function get(storeName, id) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.get(id);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * 获取所有记录
   */
  async function getAll(storeName) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * 按索引查询
   */
  async function getByIndex(storeName, indexName, value) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const index = store.index(indexName);
      const request = index.getAll(value);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * 更新记录
   */
  async function update(storeName, data) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put({
        ...data,
        updatedAt: new Date().toISOString()
      });

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * 删除记录
   */
  async function remove(storeName, id) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.delete(id);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  /**
   * 统计记录数
   */
  async function count(storeName) {
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.count();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  // LocalStorage 辅助方法 (用于简单配置)
  function setLocal(key, value) {
    try {
      localStorage.setItem(`soulMend_${key}`, JSON.stringify(value));
    } catch (e) {
      console.warn('LocalStorage写入失败:', e);
    }
  }

  function getLocal(key) {
    try {
      const item = localStorage.getItem(`soulMend_${key}`);
      return item ? JSON.parse(item) : null;
    } catch (e) {
      console.warn('LocalStorage读取失败:', e);
      return null;
    }
  }

  function removeLocal(key) {
    localStorage.removeItem(`soulMend_${key}`);
  }

  // 公开接口
  return {
    init,
    add,
    get,
    getAll,
    getByIndex,
    update,
    remove,
    count,
    setLocal,
    getLocal,
    removeLocal
  };
})();

// 导出
window.Storage = Storage;
