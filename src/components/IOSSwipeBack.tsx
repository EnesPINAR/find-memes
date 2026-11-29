import React, { createContext, useContext } from 'react';
import { View, StyleSheet } from 'react-native';

export interface SwipeBackContextType {
  isSwiping: boolean;
  pageScrollEnabled: boolean;
}

const DEFAULT_CONTEXT: SwipeBackContextType = {
  isSwiping: false,
  pageScrollEnabled: true,
};

export const SwipeBackContext = createContext<SwipeBackContextType>(DEFAULT_CONTEXT);
export const useSwipeBack = () => useContext(SwipeBackContext);

export const IOSSwipeBack: React.FC<{
  onBack?: () => void;
  enabled?: boolean;
  previousContent?: React.ReactNode;
  children: React.ReactNode | ((context: SwipeBackContextType) => React.ReactNode);
}> = ({ children }) => {
  return (
    <View style={styles.container}>
      <SwipeBackContext.Provider value={DEFAULT_CONTEXT}>
        {typeof children === 'function' ? children(DEFAULT_CONTEXT) : children}
      </SwipeBackContext.Provider>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
