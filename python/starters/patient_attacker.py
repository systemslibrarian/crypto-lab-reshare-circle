def predict(scenario) -> list[bool]:
    info = scenario.info()

    answers = []
    for committee in info["committees"]:
        print(committee["name"], "needs", committee["threshold"], "of", len(committee["custodians"]), "custodians")
        print("   epochs:", committee["epochs"], " reshared after:", committee["reshared_after"])
        for theft in committee["thefts"]:
            print("   stolen in epoch", theft["epoch"], "from", theft["custodian"])

        # TODO: can the attacker reconstruct the secret of this committee?
        answers.append(False)

    # One answer for each committee, in this order.
    return answers
