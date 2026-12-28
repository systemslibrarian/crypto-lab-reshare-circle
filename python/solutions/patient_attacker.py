def predict(scenario) -> list[bool]:
    answers = []
    for committee in scenario.info()["committees"]:
        custodians = {}  # for each set of shares that fit together: whose shares the attacker holds
        for theft in committee["thefts"]:
            # Shares fit together when no resharing happened between the thefts. So count how often
            # the committee had reshared before this theft. Equal counts mean shares that fit.
            before = sum(turn < theft["epoch"] for turn in committee["reshared_after"])
            custodians.setdefault(before, set()).add(theft["custodian"])

        # A set keeps every custodian once: two copies of the same share are still one share.
        most = max(len(names) for names in custodians.values())
        answers.append(most >= committee["threshold"])
    return answers
