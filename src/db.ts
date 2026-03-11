export const dbGet = (key: string) => {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : null;
  } catch {
    return null;
  }
};

export const dbSet = (key: string, val: any) => {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch (e) {
    console.error("DB set error", e);
  }
};

export const dbGetAll = (prefix: string) => {
  try {
    const items = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix)) {
        const val = localStorage.getItem(key);
        if (val) items.push(JSON.parse(val));
      }
    }
    return items;
  } catch {
    return [];
  }
};

export const dbDelete = (key: string) => {
  try {
    localStorage.removeItem(key);
  } catch (e) {
    console.error("DB delete error", e);
  }
};
