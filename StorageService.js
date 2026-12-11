import AsyncStorage from '@react-native-async-storage/async-storage';

const NOTES_KEY = '@my_notes';

// READ: Get notes from local device storage.
export async function getNotes() {
  try {
    const storedValue = await AsyncStorage.getItem(NOTES_KEY);

    if (storedValue === null) {
      return [];
    }

    return JSON.parse(storedValue);
  } catch (error) {
    console.log('Error reading notes:', error);
    throw error;
  }
}

// CREATE / UPDATE / DELETE: Save the complete notes array.
export async function saveNotes(notes) {
  try {
    const jsonValue = JSON.stringify(notes);
    await AsyncStorage.setItem(NOTES_KEY, jsonValue);
  } catch (error) {
    console.log('Error saving notes:', error);
    throw error;
  }
}
