import re
import os
import json

def parse_game_file(file_path):
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    data = {
        "game_id": os.path.basename(file_path).replace('.md', ''),
        "placement": "Unknown",
        "date": "March 9, 2026",
        "players": [],
        "zones": [],
        "events": []
    }
    
    # Placement
    place_match = re.search(r'(\d+(?:st|nd|rd|th) place)', content)
    if place_match:
        data["placement"] = place_match.group(1)

    # Helper to extract a block after a header
    def get_stat(block, key, is_float=False):
        pattern = rf'{key}\s*([\d.]+(?:\s+\([\d.]+%?\))?)'
        match = re.search(pattern, block)
        if match:
            val_str = match.group(1).split(' ')[0]
            try:
                if is_float or '.' in val_str: return float(val_str)
                return int(val_str)
            except: return 0
        return 0

    # Extract Zone Surge Data
    zone_matches = re.finditer(r'Placeholder\s+([\d.]+)%', content)
    for i, match in enumerate(zone_matches):
        data["zones"].append({
            "zone": i + 1,
            "surge_percent": float(match.group(1))
        })

    # Player 1: blackgirlslikeme
    p1_section = re.search(r'blackgirlslikeme\s+Combat Stats(.*?)(?=whitegirlslikeme|Team Statistics|$)', content, re.S)
    if p1_section:
        block = p1_section.group(1)
        p1 = {
            "name": "blackgirlslikeme",
            "damage": get_stat(block, "Damage to Players"),
            "eliminations": get_stat(block, "Total Eliminations"),
            "time_alive": (re.search(r'Time Alive\s+(\d+m\s+\d+s)', block) or re.search(r'Time Alive\s+(\d+s)', block)).group(1) if re.search(r'Time Alive\s+(\d+m\s+\d+s)', block) or re.search(r'Time Alive\s+(\d+s)', block) else "0m 0s",
            "storm_damage": get_stat(block, "Storm Damage Taken"),
            "builds_placed": get_stat(block, "Builds Placed"),
            "wood": get_stat(block, "Wood Gathered"),
            "stone": get_stat(block, "Stone Gathered"),
            "metal": get_stat(block, "Metal Gathered"),
            "damage_received": get_stat(block, "Damage from Players"),
            "accuracy": get_stat(block, "Accuracy", True),
            "headshots": get_stat(block, "Headshots"),
            "health_healed": get_stat(block, "Health Healed"),
            "shield_healed": get_stat(block, "Shield Healed"),
        }
        data["players"].append(p1)

    # Player 2: whitegirlslikeme
    p2_section = re.search(r'whitegirlslikeme\s+Eliminations(.*?)(?=Best Weapon|Team Statistics|Performance|$)', content, re.S)
    if p2_section:
        block = p2_section.group(1)
        p2 = {
            "name": "whitegirlslikeme",
            "damage": get_stat(block, "Damage to Players"),
            "eliminations": get_stat(block, "Eliminations"),
            "damage_received": get_stat(block, "Damage from Players"),
            "accuracy": get_stat(block, "Accuracy", True),
            "headshots": get_stat(block, "Headshots"),
            "health_healed": get_stat(block, "Health Healed"),
            "shield_healed": get_stat(block, "Shield Healed"),
        }
        data["players"].append(p2)

    # Extract Timeline Events
    # The format looks like:
    # 01:35
    # Player skin
    # Kasayoh
    # knocked
    # Player skin
    # FNL squizy
    
    # Extract Timeline Events
    lines = [l.strip() for l in content.split('\n')]
    team_names = ["blackgirlslikeme", "whitegirlslikeme"]
    
    current_time = "00:00"
    for i, line in enumerate(lines):
        if re.match(r'^\d{2}:\d{2}$', line):
            current_time = line
            
        elif line in ['knocked', 'eliminated', 'revived', 'rebooted', 'was']:
            event_type = line
            if event_type == 'was' and i + 1 < len(lines):
                if lines[i+1] in ['knocked', 'eliminated']:
                    event_type = lines[i+1]
            
            # Search for primary player and secondary player
            # Primary is usually i-1, i-2
            # Secondary is usually i+1, i+2
            p1 = ""
            for offset in range(1, 4):
                if i - offset >= 0:
                    name = lines[i-offset]
                    if name and name not in ["Player skin", "Loading...", "eliminated", "knocked", "revived", "rebooted", "was", current_time] and not re.match(r'^\d{2}:\d{2}$', name):
                        p1 = name
                        break
            
            p2 = ""
            for offset in range(1, 4):
                if i + offset < len(lines):
                    name = lines[i+offset]
                    # Filter out helper text like "with Shotgun", "1 elim", "NPC"
                    if name and name not in ["Player skin", "Loading...", "eliminated", "knocked", "revived", "rebooted", "was", current_time, "NPC"] and not re.match(r'^\d{2}:\d{2}$', name) and not name.startswith("with ") and not name.endswith(" elim") and not name.endswith(" elims"):
                        p2 = name
                        break

            # Logic: If p1 is a team member, they are the primary actor (dealt/got)
            if p1 in team_names:
                # Is it DEALT or RECEIVED?
                # For 'revived'/'rebooted', p1 is usually the one who was acted upon or did it?
                # In the log: [Person] [revived] [Helper]
                # Line 650: The Clutch, 651: revived, 653: n4y Machel
                # So p1 is the one who was revived.
                
                # If they are in team_names as p1, and the next line is "revived", they GOT revived.
                if event_type in ['knocked', 'eliminated']:
                    # Check if p1 is the attacker or victim. 
                    # In "X was knocked by Y", X is p1. 
                    # In "X knocked Y", X is p1.
                    # We look at the line before event_type.
                    is_passive = (i > 0 and lines[i-1] == 'was')
                    
                    if is_passive:
                        data["events"].append({
                            "time": current_time,
                            "type": f"got {event_type}",
                            "player": p1,
                            "aggressor": p2
                        })
                    else:
                        data["events"].append({
                            "time": current_time,
                            "type": event_type,
                            "player": p1,
                            "target": p2
                        })
                else:
                    data["events"].append({
                        "time": current_time,
                        "type": event_type,
                        "player": p1,
                        "helper": p2
                    })
            elif p2 in team_names:
                # They are the target/helper
                if event_type in ['knocked', 'eliminated']:
                    is_passive = (i > 0 and lines[i-1] == 'was')
                    if is_passive:
                        # p2 is the aggressor
                        pass # handled when we see team name as p1? 
                        # Wait, what if the team name only appears as p2?
                        # "Opponent was knocked by [TeamMember]"
                        data["events"].append({
                            "time": current_time,
                            "type": event_type,
                            "player": p2,
                            "target": p1
                        })
                    else:
                        # "Opponent knocked [TeamMember]"
                        data["events"].append({
                            "time": current_time,
                            "type": f"got {event_type}",
                            "player": p2,
                            "aggressor": p1
                        })
                else:
                    # [Person] [revived] [TeamMember] -> TeamMember helped
                    data["events"].append({
                        "time": current_time,
                        "type": f"helped {event_type}",
                        "player": p2,
                        "target": p1
                    })

    return data

all_games = []
for i in range(1, 11):
    file_path = f'/Users/aidenbender/Desktop/Why we didnt qual/game{i}.md'
    if os.path.exists(file_path):
        all_games.append(parse_game_file(file_path))

# Process Benchmarks
def get_int_place(p_str):
    try: return int(re.search(r'\d+', p_str).group())
    except: return 100

all_games.sort(key=lambda x: get_int_place(x['placement']))

bottom_games = [g for g in all_games if get_int_place(g['placement']) >= 26]
if bottom_games:
    benchmark = {
        "avg_damage": sum(sum(p['damage'] for p in g['players']) for g in bottom_games) / len(bottom_games),
        "avg_damage_received": sum(sum(p.get('damage_received', 0) for p in g['players']) for g in bottom_games) / len(bottom_games),
        "avg_elims": sum(sum(p['eliminations'] for p in g['players']) for g in bottom_games) / len(bottom_games),
        "avg_accuracy": sum(sum(p.get('accuracy', 0) for p in g['players']) for g in bottom_games) / (len(bottom_games) * 2),
        "avg_heals": sum(sum(p.get('health_healed', 0) + p.get('shield_healed', 0) for p in g['players']) for g in bottom_games) / len(bottom_games)
    }
else:
    benchmark = {"avg_damage": 0, "avg_elims": 0, "avg_accuracy": 0, "avg_heals": 0}

output = {
    "games": all_games,
    "benchmarks": {
        "bottom_bracket": benchmark
    }
}

with open('/Users/aidenbender/Desktop/Why we didnt qual/data.json', 'w') as f:
    json.dump(output, f, indent=4)
