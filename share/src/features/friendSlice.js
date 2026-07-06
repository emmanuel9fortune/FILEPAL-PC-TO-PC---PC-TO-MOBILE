import { createSlice } from '@reduxjs/toolkit';

const loadfrndFromLocalStorage = () => {
  const savedfrnd = localStorage.getItem('frnd');
  return savedfrnd ? JSON.parse(savedfrnd) : { items: [] };
};

const savefrndToLocalStorage = (items) => {
  localStorage.setItem('frnd', JSON.stringify({ items }));
};

const frndSlice = createSlice({
  name: 'frnd',
  initialState: loadfrndFromLocalStorage(),
  reducers: {
    addTofrnd(state, action) {
      const existingItem = state.items.find(item => item.id === action.payload.id);
  
      if (!existingItem) {
        state.items.push(action.payload);
        savefrndToLocalStorage(state.items);
      }
    },
    removeFromfrnd(state, action) {
      state.items = state.items.filter(item => item.id !== action.payload);
      savefrndToLocalStorage(state.items);
    },
    emptyfrnd(state, action) {
      state.items = [];
      savefrndToLocalStorage(state.items);
    },
    editfrndItem(state, action) {
      const { id, quantity, totalPrice, actualPrice } = action.payload;
      const index = state.items.findIndex(item => item.id === id);

      if (index !== -1) {
        // ✅ update directly via index — ensures mutation is tracked
        state.items[index] = {
          ...state.items[index],
          quantity,
          totalPrice,
          actualPrice,
        };

        savefrndToLocalStorage(state.items);
      }
    }
  },
});
export const selectfrndTotalPrice = (state) => {
  return state.frnd.items.reduce((total, item) => total + item.totalPrice, 0);
};
export const selectfrndactualPrice = (state) => {
  return state.frnd.items.reduce((total, item) => total + item.actualPrice, 0);
};
export const { addTofrnd, editfrndItem, removeFromfrnd, emptyfrnd } = frndSlice.actions; 
export default frndSlice.reducer;
