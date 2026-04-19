import sys
from agent.logseq_tools import get_logseq_journal_entry

if __name__ == "__main__":
    # Test for today
    today_entry = get_logseq_journal_entry("today")
    print("Today's Logseq Journal Entry:\n------------------------------")
    print(today_entry)
    print("\n")
    # Test for 2026-04-06
    entry_6th = get_logseq_journal_entry("2026-04-06")
    print("Logseq Journal Entry for 2026-04-06:\n------------------------------")
    print(entry_6th)
