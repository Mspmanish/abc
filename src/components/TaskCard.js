// src/components/TaskCard.js
import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';

function priorityColor(priority) {
  switch (priority) {
    case 'high':
      return '#ff5252';
    case 'medium':
      return '#ffb300';
    default:
      return '#4caf50';
  }
}

export default function TaskCard({
  task,
  isMine = false,
  onPress,
  onToggleStatus,
  onEdit,
  onDelete,
}) {
  const isCompleted = task.status === 'completed';

  const renderCheckbox = () => {
    if (isMine && onToggleStatus) {
      return (
        <TouchableOpacity
          onPress={onToggleStatus}
          style={[
            styles.checkbox,
            isCompleted && {
              backgroundColor: '#111',
              borderColor: '#111',
            },
          ]}
        >
          {isCompleted && (
            <Icon name="checkmark" size={18} color="#fff" />
          )}
        </TouchableOpacity>
      );
    }

    // read-only checkbox for others ke tasks
    return (
      <View
        style={[
          styles.checkbox,
          isCompleted && {
            backgroundColor: '#111',
            borderColor: '#111',
          },
        ]}
      >
        {isCompleted && (
          <Icon name="checkmark" size={18} color="#fff" />
        )}
      </View>
    );
  };

  const dueLabel = task.dueDate
    ? new Date(task.dueDate).toLocaleDateString()
    : 'No date';

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      style={[
        styles.card,
        isCompleted && {
          opacity: 0.75,
          backgroundColor: '#f4f4f4',
        },
      ]}
    >
      <View style={styles.left}>
        {renderCheckbox()}

        <View style={styles.content}>
          {/* Title + description preview */}
          <Text
            style={[
              styles.title,
              isCompleted && { textDecorationLine: 'line-through' },
            ]}
            numberOfLines={1}
          >
            {task.title}
          </Text>

          {task.description ? (
            <Text style={styles.description} numberOfLines={1}>
              {task.description}
            </Text>
          ) : null}

          {/* Meta row: due date + priority + status */}
          <View style={styles.metaRow}>
            <View style={styles.duePill}>
              <Icon
                name="calendar-clear-outline"
                size={12}
                color="#666"
                style={{ marginRight: 4 }}
              />
              <Text style={styles.dueText}>{dueLabel}</Text>
            </View>

            <View
              style={[
                styles.priorityBadge,
                { backgroundColor: priorityColor(task.priority) + '20' },
              ]}
            >
              <View
                style={[
                  styles.priorityDot,
                  { backgroundColor: priorityColor(task.priority) },
                ]}
              />
              <Text
                style={[
                  styles.priorityText,
                  { color: priorityColor(task.priority) },
                ]}
              >
                {task.priority ? task.priority.toUpperCase() : 'LOW'}
              </Text>
            </View>

            <Text
              style={[
                styles.statusText,
                isCompleted && { color: '#2e7d32' },
              ]}
            >
              {isCompleted ? 'Completed' : 'Pending'}
            </Text>
          </View>
        </View>
      </View>

      {/* Sirf apne tasks pe actions */}
      {isMine && (onEdit || onDelete) && (
        <View style={styles.actions}>
          {onEdit && (
            <TouchableOpacity onPress={onEdit} style={styles.iconBtn}>
              <Icon name="create-outline" size={20} color="#555" />
            </TouchableOpacity>
          )}
          {onDelete && (
            <TouchableOpacity onPress={onDelete} style={styles.iconBtn}>
              <Icon name="trash-outline" size={20} color="#e53935" />
            </TouchableOpacity>
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 20,
    backgroundColor: '#fff',
    marginBottom: 14,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 10,
    elevation: 3,
    minHeight: 88, // 👈 card ko thoda bada feel
  },
  left: {
    flexDirection: 'row',
    flex: 1,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    borderColor: '#ccc',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111',
  },
  description: {
    fontSize: 12,
    color: '#777',
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  duePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#f1f1f1',
    marginRight: 6,
  },
  dueText: {
    fontSize: 11,
    color: '#555',
  },
  priorityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginRight: 8,
  },
  priorityDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    marginRight: 4,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statusText: {
    fontSize: 11,
    color: '#555',
  },
  actions: {
    justifyContent: 'space-between',
    marginLeft: 10,
    paddingVertical: 4,
  },
  iconBtn: {
    padding: 6,
    borderRadius: 999,
  },
});
