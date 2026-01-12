// src/screens/MyTasksScreen.js
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import auth from '@react-native-firebase/auth';
import { dbRoot } from '../config/firebase';
import TaskCard from '../components/TaskCard';

export default function MyTasksScreen({ navigation }) {
  const [tasks, setTasks] = useState([]);

  useEffect(() => {
    const uid = auth().currentUser?.uid;
    if (!uid) return;

    // 🔹 Sirf current user ke tasks
    const ref = dbRoot().child(`tasks/${uid}`);
    const listener = ref.on('value', (snap) => {
      const data = snap.val() || {};
      const arr = Object.keys(data).map((id) => ({
        id,
        ...data[id],
        ownerId: uid, // detail ke liye pass karenge
      }));

      // ⚠️ Pehle yaha completed ko filter out kar rahe the,
      // isliye complete karte hi list se gayab lagta tha (delete jaisa).
      // Ab koi filter nahi – pending + completed dono dikhayenge.
      setTasks(arr);
    });

    return () => ref.off('value', listener);
  }, []);

  const onToggleStatus = (task) => {
    const uid = auth().currentUser?.uid;
    if (!uid) return;

    const newStatus =
      task.status === 'completed' ? 'pending' : 'completed';

    dbRoot()
      .child(`tasks/${uid}/${task.id}`)
      .update({ status: newStatus, updatedAt: Date.now() });
  };

  const onDeleteTask = (task) => {
    const uid = auth().currentUser?.uid;
    if (!uid) return;
    dbRoot().child(`tasks/${uid}/${task.id}`).remove();
  };

  const renderItem = ({ item }) => {
    const uid = auth().currentUser?.uid;
    const ownerId = uid; // MyTasks hamesha current user ke liye hi

    return (
      <TaskCard
        task={item}
        isMine={true} // 🔹 ye wala version use karna jo isMine support karta hai
        onPress={() =>
          navigation.navigate('TaskDetails', {
            taskId: item.id,
            ownerId,          // 🔹 detail screen ko pata rahe kaun ka task
          })
        }
        onToggleStatus={() => onToggleStatus(item)}
        onEdit={() =>
          navigation.navigate('EditTask', { taskId: item.id })
        }
        onDelete={() => onDeleteTask(item)}
      />
    );
  };

  const pendingCount = tasks.filter((t) => t.status !== 'completed').length;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Tasks</Text>
      <Text style={styles.subTitle}>
        {tasks.length} total • {pendingCount} pending
      </Text>

      <FlatList
        style={{ marginTop: 16 }}
        data={tasks}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon
              name="hourglass-outline"
              size={40}
              color="#ddd"
              style={{ marginBottom: 8 }}
            />
            <Text style={styles.emptyTitle}>No tasks yet</Text>
            <Text style={styles.emptyText}>
              Create a task from the Home screen to get started.
            </Text>
          </View>
        }
        contentContainerStyle={
          tasks.length === 0 ? { flex: 1, justifyContent: 'center' } : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 50,
    backgroundColor: '#f2f2f7',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111',
  },
  subTitle: {
    fontSize: 13,
    color: '#777',
    marginTop: 4,
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  emptyText: {
    marginTop: 6,
    fontSize: 13,
    color: '#888',
    textAlign: 'center',
  },
});
