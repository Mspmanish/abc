import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

const pillBase = {
  paddingHorizontal: 10,
  paddingVertical: 6,
  borderRadius: 999,
  borderWidth: 1,
  borderColor: '#eee',
  marginRight: 8,
  flexDirection: 'row',
  alignItems: 'center',
};

export default function FilterBar({
  priority,
  status,
  sortBy,
  setPriority,
  setStatus,
  setSortBy,
}) {
  return (
    <View style={styles.container}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <Text style={styles.label}>Priority:</Text>
        {['all', 'high', 'medium', 'low'].map((p) => (
          <TouchableOpacity
            key={p}
            onPress={() => setPriority(p)}
            style={[
              pillBase,
              priority === p && { backgroundColor: '#111', borderColor: '#111' },
            ]}
          >
            <Text
              style={[
                styles.pillText,
                priority === p && { color: '#fff' },
              ]}
            >
              {p.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}

        <Text style={styles.label}>Status:</Text>
        {['all', 'pending', 'completed'].map((s) => (
          <TouchableOpacity
            key={s}
            onPress={() => setStatus(s)}
            style={[
              pillBase,
              status === s && { backgroundColor: '#111', borderColor: '#111' },
            ]}
          >
            <Text
              style={[
                styles.pillText,
                status === s && { color: '#fff' },
              ]}
            >
              {s.toUpperCase()}
            </Text>
          </TouchableOpacity>
        ))}

        <Text style={styles.label}>Sort:</Text>
        {[
          { key: 'dueDateAsc', label: 'Due ↑', icon: 'calendar-outline' },
          { key: 'dueDateDesc', label: 'Due ↓', icon: 'calendar-outline' },
          { key: 'priorityDesc', label: 'Priority', icon: 'flame-outline' },
          { key: 'titleAsc', label: 'A-Z', icon: 'text-outline' },
          { key: 'titleDesc', label: 'Z-A', icon: 'text-outline' },
        ].map((s) => (
          <TouchableOpacity
            key={s.key}
            onPress={() => setSortBy(s.key)}
            style={[
              pillBase,
              sortBy === s.key && { backgroundColor: '#111', borderColor: '#111' },
            ]}
          >
            <Icon
              name={s.icon}
              size={14}
              color={sortBy === s.key ? '#fff' : '#555'}
              style={{ marginRight: 4 }}
            />
            <Text
              style={[
                styles.pillText,
                sortBy === s.key && { color: '#fff' },
              ]}
            >
              {s.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  label: {
    fontSize: 11,
    color: '#777',
    marginRight: 4,
    alignSelf: 'center',
  },
  pillText: {
    fontSize: 11,
    color: '#555',
    fontWeight: '600',
  },
});
