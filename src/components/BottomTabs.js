import React from 'react';
import { View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from 'react-native-vector-icons/Ionicons';

import TaskListScreen from '../screens/TaskListScreen';
import MyTasksScreen from '../screens/MyTasksScreen';
import ProfileScreen from '../screens/Profile';

const Tab = createBottomTabNavigator();

function TabIcon({ name, color, focused }) {
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={name} size={24} color={color} />
      {focused && (
        <View
          style={{
            width: 6,
            height: 6,
            borderRadius: 3,
            backgroundColor: color,
            marginTop: 3,
          }}
        />
      )}
    </View>
  );
}

export default function BottomTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarShowLabel: true,
        tabBarLabelStyle: { fontSize: 11, marginBottom: 2 },
        tabBarStyle: {
          borderTopWidth: 0,
          elevation: 5,
          backgroundColor: '#fff',
          paddingBottom: 6,
          height: 60,
        },
        tabBarIcon: ({ color, focused }) => {
          let iconName = 'home-outline';

          if (route.name === 'Home') iconName = 'home-outline';
          else if (route.name === 'MyTasks') iconName = 'list-outline';
          else if (route.name === 'Profile') iconName = 'person-outline';

          return <TabIcon name={iconName} color={color} focused={focused} />;
        },
        tabBarActiveTintColor: '#111',
        tabBarInactiveTintColor: '#9e9e9e',
      })}
    >
      <Tab.Screen name="Home" component={TaskListScreen} />
      <Tab.Screen name="MyTasks" component={MyTasksScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
