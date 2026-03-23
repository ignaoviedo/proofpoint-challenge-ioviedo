import re
from collections import Counter

def analyze_word_frequency(file_path):
    try:
        #Read the text file
        with open(file_path, 'r', encoding='utf-8') as file:
            text = file.read()

        #Normalize and extract words
        words = re.findall(r'[a-záéíóúñü0-9]+', text.lower())

        if not words:
            print("The file is empty or contains no words.")
            return

        #Count and get the Top 10 
        word_counts = Counter(words)
        top_10_words = word_counts.most_common(10)

        #Display the result
        print("Top 10 most frequent words:")
        print("-" * 35)
        
        #Iterate through the list to print
        for index, (word, count) in enumerate(top_10_words, start=1):
            print(f"{index}. \"{word}\" - {count} times")

    except FileNotFoundError:
        print(f"Error: Could not find the file at path '{file_path}'.")
    except Exception as error:
        print(f"An unexpected error occurred: {error}")

if __name__ == "__main__":
    analyze_word_frequency('test_text.txt')