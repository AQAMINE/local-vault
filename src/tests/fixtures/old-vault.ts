/**
 * Written by the version before the password check existed, with the master
 * password "password1234" and made-up data. Never change it: it proves that old files still open.
 */
export const OLD_VAULT_PASSWORD = "password1234";

export const OLD_VAULT_FILE = JSON.stringify({
  format: "MYVAULT",
  version: 1,
  kdf: {
    algorithm: "Argon2id",
    salt: "r21IiER87mQkDd0LoO9sJA==",
    parameters: {
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1
    }
  },
  encryption: {
    algorithm: "AES-256-GCM",
    nonce: "v3RWIGC8UH5LHisp",
    tagLength: 128
  },
  ciphertext: "yYvx6O5zea6asztlF4vkkflM4wKAKxwM7xeDiym9COCxq1xXTXu7YTydvcUuzU8tGeJ2x0oG1T3RAscPsBGbD/TjqslrnY2Vfq/W6xXjXKiIj1DWoVeEz21g1ZZ/UCFwpBaD5SvL/J7jsJM8BdFp5o1PF4uwwoWHwCmBlLIsjaKUald6l0NclQ7dV1zeMlf/NbctMic5TytOtOMPXGR3bsGZsM0V8nH5QokheGznGZIhpjdTYfAZ9uT5X/547sngmUjn44+2E1S6OnQ3TsPd4MMei6GBL6iggkqPzJwfoRbs9f78yG1OHPyVNgVXYmoJ05fiW4jYANdxTUfhh2b+8ZU65a4lezOKe8sfQPYMf2d43x/Sx8wII8+nind7wAPNb+uAgkB1"
});

/** The same for content version 2: one password with an icon, and one card. */
export const OLD_VAULT_2_PASSWORD = "violet tractor hums at dawn";

export const OLD_VAULT_2_FILE = JSON.stringify({
  format: "MYVAULT",
  version: 1,
  kdf: {
    algorithm: "Argon2id",
    salt: "UvwGgqdR1SOXQvL41lEQRQ==",
    parameters: {
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 1
    }
  },
  encryption: {
    algorithm: "AES-256-GCM",
    nonce: "un6VbVdV5PL88ZyL",
    tagLength: 128
  },
  ciphertext: "F75WCBZ4FKB66ycelDAuwOzfPCpOcq/2xg8llfyt20mp53NmLYbQoFhLOoxBVoXOCwngqvbKN+Nv+Jp/rtnmY+iIOhxQ5eHcPT9gBKgooBorBwkHv+GqpSu++kNT4LoPtIW6O5bu9Og7EWseWjEPXQJ2TJaxAD2uK1nEWUDTCz6mLmekpHuN1wJJfLPsZn7piAbdDr/EKPlnyrsBhNnGfZUqLKDj6Owp+PrfUNR1OtARAk21Y1QNE6+lPb5pFSFctIYVqqdGGp7oOYsUYdWk17VXiAZY9KcSxQV+OXRLUkr9laFVb/NLWAG+ZMAJXcI31txQNh+r2EJLUEdETF5sDSQU/csnEI5Y00mVDOtzRXpzaktVC4fnJZMFBxwCH2TY8WtXrUpWZ0ZRWEDOyQWrlIM40x16KKjFHb0X50sx9yCK76eoRDgzIR5rHAy01PQbviegxiPXTekg0mEbgeYbEABbxerz7Ro857jNmKnVhaA4mdCkaLOehKPtyF/YZ0raQj2gT580u/NiIXKaiOzrqJiEH8eCEhMiLWLTZWdqoF87TJkCM62ZEVtorsL93BRwV9t17bBDyc7tLrmcycsKKeUCFu3tfQYfT44jczdDzE/SyBYzzyYG7O/03wgJRR0nNRPAjaLoWLEOfLUJn9gjDdMYq+SJDX7XZdlTLfaW+CcfbdvZH1Y9fkSTLlXRDvP8a1/rnyhkCxjW"
});
