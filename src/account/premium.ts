/** Nothing is for sale yet: while testing, every extra is open to everyone. Turn this on only when the stores can take payment. */
export const ON_SALE = false;
export const usePremium = () => !ON_SALE;
