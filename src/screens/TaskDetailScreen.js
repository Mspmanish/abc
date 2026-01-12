// src/screens/TaskDetailScreen.js
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import auth from '@react-native-firebase/auth';
import { dbRoot } from '../config/firebase';

export default function TaskDetailScreen({ route, navigation }) {
  const { taskId, ownerId } = route.params;
  const [task, setTask] = useState(null);
  const [deleteVisible, setDeleteVisible] = useState(false);

  const currentUid = auth().currentUser?.uid;
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!ownerId || !taskId) return;

    const ref = dbRoot().child(`tasks/${ownerId}/${taskId}`);
    const listener = ref.on('value', (snap) => {
      const data = snap.val();
      if (data) {
        setTask({ id: taskId, ...data, ownerId });
      } else {
        setTask(null);
      }
      setLoading(false);
    });

    return () => ref.off('value', listener);
  }, [taskId, ownerId]);

  if (loading || !task) {
    return (
      <View style={styles.center}>
        <Text>Loading task...</Text>
      </View>
    );
  }

  const isCompleted = task.status === 'completed';
  const isMine =
    currentUid &&
    (task.userId === currentUid || task.ownerId === currentUid);

  const toggleStatus = () => {
    if (!isMine) return;
    dbRoot()
      .child(`tasks/${ownerId}/${task.id}`)
      .update({
        status: isCompleted ? 'pending' : 'completed',
        updatedAt: Date.now(),
      });
  };

  const deleteTask = () => {
    if (!isMine) return;
    dbRoot().child(`tasks/${ownerId}/${task.id}`).remove();
    setDeleteVisible(false);
    navigation.goBack();
  };

  const priorityLabel = (p) =>
    p ? p.charAt(0).toUpperCase() + p.slice(1) : 'Low';

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Icon name="chevron-back" size={26} color="#111" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Task Details</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingBottom: 40,
        }}
      >
        <View style={styles.card}>
          <Text
            style={[
              styles.title,
              isCompleted && { textDecorationLine: 'line-through' },
            ]}
          >
            {task.title}
          </Text>
          <Text style={styles.meta}>
            Due:{' '}
            {task.dueDate
              ? new Date(task.dueDate).toLocaleString()
              : 'No due date'}
          </Text>

          <View style={styles.row}>
            <Text style={styles.chip}>
              Priority: {priorityLabel(task.priority)}
            </Text>
            <Text style={styles.chip}>
              Status: {isCompleted ? 'Completed' : 'Pending'}
            </Text>
          </View>

          {task.description ? (
            <>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.bodyText}>{task.description}</Text>
            </>
          ) : null}

          {task.notes ? (
            <>
              <Text style={styles.sectionTitle}>Notes</Text>
              <Text style={styles.bodyText}>{task.notes}</Text>
            </>
          ) : null}
        </View>

        {/* 🔹 Actions sirf apne task pe */}
        {isMine && (
          <View style={styles.footerActions}>
            <TouchableOpacity
              style={[
                styles.primaryBtn,
                isCompleted && {
                  backgroundColor: '#fff',
                  borderWidth: 1,
                  borderColor: '#111',
                },
              ]}
              onPress={toggleStatus}
            >
              <Text
                style={[
                  styles.primaryText,
                  isCompleted && { color: '#111' },
                ]}
              >
                {isCompleted
                  ? 'Mark as Incomplete'
                  : 'Mark as Completed'}
              </Text>
            </TouchableOpacity>

            <View style={styles.row}>
              <TouchableOpacity
                style={[styles.secondaryBtn, { marginRight: 8 }]}
                onPress={() =>
                  navigation.navigate('EditTask', {
                    taskId: task.id,
                  })
                }
              >
                <Icon name="create-outline" size={18} color="#111" />
                <Text style={styles.secondaryText}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: '#ffe5e5' },
                ]}
                onPress={() => setDeleteVisible(true)}
              >
                <Icon
                  name="trash-outline"
                  size={18}
                  color="#e53935"
                />
                <Text
                  style={[
                    styles.secondaryText,
                    { color: '#e53935' },
                  ]}
                >
                  Delete
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Delete confirm modal */}
      <Modal
        visible={deleteVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Delete task?</Text>
            <Text style={styles.modalText}>
              This action cannot be undone.
            </Text>

            <View style={styles.modalButtonsRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setDeleteVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalDeleteBtn}
                onPress={deleteTask}
              >
                <Text style={styles.modalDeleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    paddingTop: 50,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    marginBottom: 10,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
  },
  card: {
    marginTop: 8,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 3,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111',
  },
  meta: {
    fontSize: 13,
    color: '#777',
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
  },
  chip: {
    fontSize: 12,
    color: '#555',
    backgroundColor: '#f2f2f2',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    marginRight: 8,
    marginBottom: 4,
  },
  sectionTitle: {
    marginTop: 16,
    fontSize: 14,
    fontWeight: '700',
    color: '#111',
  },
  bodyText: {
    fontSize: 13,
    color: '#555',
    marginTop: 6,
  },
  footerActions: {
    marginTop: 24,
  },
  primaryBtn: {
    height: 50,
    borderRadius: 16,
    backgroundColor: '#111',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  primaryText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  secondaryText: {
    fontSize: 13,
    color: '#111',
    marginLeft: 4,
    fontWeight: '600',
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBox: {
    width: '82%',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 18,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
  },
  modalText: {
    marginTop: 8,
    fontSize: 13,
    color: '#666',
  },
  modalButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 18,
  },
  modalCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#f2f2f2',
    marginRight: 8,
  },
  modalCancelText: {
    fontSize: 13,
    color: '#444',
    fontWeight: '500',
  },
  modalDeleteBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#e53935',
  },
  modalDeleteText: {
    fontSize: 13,
    color: '#fff',
    fontWeight: '600',
  },
});
