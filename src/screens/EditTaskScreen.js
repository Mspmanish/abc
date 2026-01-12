import React, { useEffect, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Platform,
} from 'react-native';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import Icon from 'react-native-vector-icons/Ionicons';
import auth from '@react-native-firebase/auth';
import { dbRoot } from '../config/firebase';

export default function EditTaskScreen({ route, navigation }) {
  const { taskId } = route.params;

  const [loadingTask, setLoadingTask] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState('medium');
  const [date, setDate] = useState(null);

  // iOS specific state for inline picker
  const [showPickerIOS, setShowPickerIOS] = useState(false);

  useEffect(() => {
    const uid = auth().currentUser?.uid;
    if (!uid || !taskId) return;

    const ref = dbRoot().child(`tasks/${uid}/${taskId}`);
    const listener = ref.on('value', (snap) => {
      const data = snap.val();
      if (data) {
        setTitle(data.title || '');
        setDescription(data.description || '');
        setNotes(data.notes || '');
        setPriority(data.priority || 'medium');
        setDate(data.dueDate || null);
      }
      setLoadingTask(false);
    });

    return () => ref.off('value', listener);
  }, [taskId]);

  const canSave = useMemo(() => title.trim().length > 0, [title]);

  const handleUpdate = async () => {
    if (!canSave) return;
    const uid = auth().currentUser?.uid;
    if (!uid || !taskId) return;

    await dbRoot()
      .child(`tasks/${uid}/${taskId}`)
      .update({
        title: title.trim(),
        description: description.trim(),
        notes: notes.trim(),
        priority,
        dueDate: date,
        updatedAt: Date.now(),
      });

    navigation.goBack();
  };

  const formatDateLabel = () => {
    if (!date) return 'Select date';
    const d = new Date(date);
    return `${d.toLocaleDateString()}`;
  };

  const openDatePicker = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: date ? new Date(date) : new Date(),
        mode: 'date',
        is24Hour: false,
        onChange: (event, selectedDate) => {
          if (event?.type === 'set' && selectedDate) {
            setDate(selectedDate.getTime());
          }
        },
      });
    } else {
      setShowPickerIOS(true);
    }
  };

  const onChangeDateIOS = (_, selectedDate) => {
    if (selectedDate) {
      setDate(selectedDate.getTime());
    }
  };

  if (loadingTask) {
    return (
      <View style={styles.center}>
        <Text style={{ color: '#555' }}>Loading task...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View className="headerRow" style={styles.headerRow}>
        <TouchableOpacity
          style={styles.headerIconBtn}
          onPress={() => navigation.goBack()}
        >
          <Icon name="chevron-back" size={22} color="#111" />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Edit Task</Text>

        <TouchableOpacity
          onPress={handleUpdate}
          disabled={!canSave}
          style={[styles.saveBtn, !canSave && { opacity: 0.3 }]}
        >
          <Text style={styles.saveText}>Update</Text>
        </TouchableOpacity>
      </View>

      {/* Body */}
      <View style={styles.body}>
        {/* Main card: title + description */}
        <View style={styles.card}>
          <Text style={styles.label}>
            Title <Text style={{ color: '#e53935' }}>*</Text>
          </Text>
          <TextInput
            style={styles.input}
            placeholder="Update task title"
            value={title}
            onChangeText={setTitle}
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Describe the task in more detail..."
            multiline
            value={description}
            onChangeText={setDescription}
          />
        </View>

        {/* Card: Due Date + Priority */}
        <View style={styles.card}>
          <Text style={styles.label}>Due Date</Text>
          <TouchableOpacity
            style={styles.dateBtn}
            onPress={openDatePicker}
          >
            <Icon name="calendar-outline" size={18} color="#555" />
            <Text style={styles.dateText}>{formatDateLabel()}</Text>
          </TouchableOpacity>

          {/* iOS inline picker */}
          {Platform.OS === 'ios' && showPickerIOS && (
            <View style={{ marginTop: 8 }}>
              <DateTimePicker
                value={date ? new Date(date) : new Date()}
                mode="date"
                display="inline"
                onChange={onChangeDateIOS}
              />
              <TouchableOpacity
                style={styles.iosDoneBtn}
                onPress={() => setShowPickerIOS(false)}
              >
                <Text style={styles.iosDoneText}>Done</Text>
              </TouchableOpacity>
            </View>
          )}

          <Text style={[styles.label, { marginTop: 16 }]}>Priority</Text>
          <View style={styles.priorityRow}>
            {['high', 'medium', 'low'].map((p) => (
              <TouchableOpacity
                key={p}
                style={[
                  styles.priorityPill,
                  priority === p && styles.prioritySelected,
                ]}
                onPress={() => setPriority(p)}
              >
                <View style={styles.priorityDotWrapper}>
                  <View
                    style={[
                      styles.priorityDot,
                      p === 'high' && { backgroundColor: '#e53935' },
                      p === 'medium' && { backgroundColor: '#ff9800' },
                      p === 'low' && { backgroundColor: '#4caf50' },
                    ]}
                  />
                </View>
                <Text
                  style={[
                    styles.priorityText,
                    priority === p && styles.priorityTextSelected,
                  ]}
                >
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Notes card */}
        <View style={styles.card}>
          <Text style={styles.label}>Notes</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Any extra notes, links, or context (optional)"
            multiline
            value={notes}
            onChangeText={setNotes}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f2f2f7',
  },
  container: {
    flex: 1,
    backgroundColor: '#f2f2f7',
    paddingTop: 50,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    marginBottom: 8,
  },
  headerIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '700',
    color: '#111',
    marginLeft: 4,
  },
  saveBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#111',
  },
  saveText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  body: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 8,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 2,
  },
  label: {
    fontSize: 12,
    color: '#777',
    marginBottom: 6,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#f7f7f9',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111',
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f7f7f9',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dateText: {
    fontSize: 14,
    color: '#555',
    marginLeft: 8,
  },
  priorityRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  priorityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginRight: 8,
    backgroundColor: '#fafafa',
  },
  prioritySelected: {
    backgroundColor: '#111',
    borderColor: '#111',
  },
  priorityDotWrapper: {
    marginRight: 6,
  },
  priorityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  priorityText: {
    fontSize: 12,
    color: '#555',
    fontWeight: '600',
  },
  priorityTextSelected: {
    color: '#fff',
  },
  iosDoneBtn: {
    alignSelf: 'flex-end',
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#111',
  },
  iosDoneText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
});
