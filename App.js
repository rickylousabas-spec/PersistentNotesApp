import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Alert,
  ActivityIndicator,
} from 'react-native';

import { getNotes, saveNotes } from './StorageService';
import NoteItem from './NoteItem';
import styles from './styles';

export default function App() {
  const [notes, setNotes] = useState([]);
  const [noteText, setNoteText] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);

  // READ: Load saved notes whenever the app starts.
  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    try {
      const savedNotes = await getNotes();
      setNotes(savedNotes);
    } catch (error) {
      Alert.alert('Error', 'Could not load your saved notes.');
    } finally {
      setLoading(false);
    }
  };

  // CREATE or UPDATE: Save the updated list to AsyncStorage.
  const handleSaveNote = async () => {
    const trimmedText = noteText.trim();

    if (!trimmedText) {
      Alert.alert('Empty note', 'Please enter a note first.');
      return;
    }

    let updatedNotes;

    if (editingId !== null) {
      updatedNotes = notes.map((note) =>
        note.id === editingId ? { ...note, text: trimmedText } : note
      );
    } else {
      const newNote = {
        id: Date.now().toString(),
        text: trimmedText,
      };
      updatedNotes = [...notes, newNote];
    }

    try {
      await saveNotes(updatedNotes);
      setNotes(updatedNotes);
      setNoteText('');
      setEditingId(null);
    } catch (error) {
      Alert.alert('Error', 'Could not save your note. Please try again.');
    }
  };

  // Load an existing note into the input so it can be edited.
  const handleEditNote = (note) => {
    setNoteText(note.text);
    setEditingId(note.id);
  };

  // DELETE: Remove a note and persist the updated list.
  const handleDeleteNote = async (id) => {
    const updatedNotes = notes.filter((note) => note.id !== id);

    try {
      await saveNotes(updatedNotes);
      setNotes(updatedNotes);

      if (editingId === id) {
        setEditingId(null);
        setNoteText('');
      }
    } catch (error) {
      Alert.alert('Error', 'Could not delete the note. Please try again.');
    }
  };

  const cancelEdit = () => {
    setEditingId(null);
    setNoteText('');
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
        <Text style={styles.loadingText}>Loading notes...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Notes</Text>
      <Text style={styles.subtitle}>Your notes are saved on this device.</Text>

      <TextInput
        style={styles.input}
        placeholder="Write a note..."
        value={noteText}
        onChangeText={setNoteText}
        multiline
      />

      <View style={styles.buttonRow}>
        <TouchableOpacity style={styles.saveButton} onPress={handleSaveNote}>
          <Text style={styles.buttonText}>
            {editingId !== null ? 'Update Note' : 'Add Note'}
          </Text>
        </TouchableOpacity>

        {editingId !== null && (
          <TouchableOpacity style={styles.cancelButton} onPress={cancelEdit}>
            <Text style={styles.buttonText}>Cancel</Text>
          </TouchableOpacity>
        )}
      </View>

      <Text style={styles.listTitle}>Saved Notes ({notes.length})</Text>

      {notes.length === 0 ? (
        <Text style={styles.emptyText}>No notes yet. Add your first note!</Text>
      ) : (
        <FlatList
          data={notes}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <NoteItem
              note={item}
              onEdit={() => handleEditNote(item)}
              onDelete={() => handleDeleteNote(item.id)}
            />
          )}
        />
      )}
    </View>
  );
}
