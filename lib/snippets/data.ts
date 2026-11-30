/**
 * All C snippets shown in the code panel, keyed by operation id.
 *
 * Lines ending in a marker like ⟦malloc⟧ (or ⟦a,b⟧ for several names) are
 * tagged so animation steps can highlight them by name instead of by
 * fragile line numbers. Markers are stripped before the code is served.
 */

const DLL_TYPES = `
typedef struct Node {
    int data;              /* 4 bytes (+4 padding)          */
    struct Node *prev;     /* 8 bytes                       */
    struct Node *next;     /* 8 bytes -> sizeof(Node) == 24 */
} Node;

typedef struct {
    Node *head;
    Node *tail;
} List;
`;

const TREE_TYPES = `
typedef struct Node {
    int data;
    struct Node *left;     /* subtree with smaller keys     */
    struct Node *right;    /* subtree with larger keys      */
} Node;                    /* sizeof(Node) == 24            */

typedef struct {
    Node *root;
} Tree;
`;

const GRAPH_TYPES = `
#define MAX_VERTICES 8

typedef struct AdjNode {
    int vertex;              /* index of the neighbour         */
    struct AdjNode *next;    /* sizeof(AdjNode) == 16          */
} AdjNode;

typedef struct {
    bool exists[MAX_VERTICES];
    AdjNode *adj[MAX_VERTICES];  /* adj[v] = head of v's list  */
} Graph;
`;

const REMOVE_FROM_LIST = `
/* pp is a pointer to whichever pointer currently leads to the node
   (either g->adj[u] itself or some node's next field). */
void removeFromList(AdjNode **pp, int target) {
    while (*pp != NULL && (*pp)->vertex != target)    ⟦scan⟧
        pp = &(*pp)->next;                             ⟦advance⟧
    if (*pp == NULL) return;          /* not found */
    AdjNode *victim = *pp;                             ⟦victim⟧
    *pp = victim->next;               /* unlink    */  ⟦unlink⟧
    free(victim);                                      ⟦free⟧
}
`;

const NEW_ADJ_NODE = `
AdjNode *newAdjNode(int v) {
    AdjNode *n = malloc(sizeof(AdjNode));    ⟦helper⟧
    n->vertex = v;                           ⟦helper⟧
    n->next = NULL;                          ⟦helper⟧
    return n;
}
`;

export const SNIPPET_SOURCES = {
  'dll-overview': {
    title: 'Doubly linked list: types & traversal',
    source: `${DLL_TYPES}
void printForward(const List *list) {
    for (Node *p = list->head; p != NULL; p = p->next)
        printf("%d ", p->data);
}

void printBackward(const List *list) {
    for (Node *p = list->tail; p != NULL; p = p->prev)
        printf("%d ", p->data);
}`,
  },

  'dll-insert-head': {
    title: 'insertHead()',
    source: `${DLL_TYPES}
void insertHead(List *list, int value) {
    Node *newNode = malloc(sizeof(Node));      ⟦malloc⟧
    newNode->data = value;                     ⟦data⟧
    newNode->prev = NULL;                      ⟦prev⟧
    newNode->next = list->head;                ⟦next⟧
    if (list->head != NULL)
        list->head->prev = newNode;            ⟦fixPrev⟧
    else
        list->tail = newNode;   /* was empty */ ⟦tail⟧
    list->head = newNode;                      ⟦head⟧
}`,
  },

  'dll-insert-tail': {
    title: 'insertTail()',
    source: `${DLL_TYPES}
void insertTail(List *list, int value) {
    Node *newNode = malloc(sizeof(Node));      ⟦malloc⟧
    newNode->data = value;                     ⟦data⟧
    newNode->next = NULL;                      ⟦next⟧
    newNode->prev = list->tail;                ⟦prev⟧
    if (list->tail != NULL)
        list->tail->next = newNode;            ⟦fixNext⟧
    else
        list->head = newNode;   /* was empty */ ⟦head⟧
    list->tail = newNode;                      ⟦tail⟧
}`,
  },

  'dll-insert-at': {
    title: 'insertAt()',
    source: `${DLL_TYPES}
void insertAt(List *list, int index, int value) {
    if (index <= 0 || list->head == NULL) {
        insertHead(list, value);
        return;
    }
    Node *cur = list->head;                            ⟦start⟧
    for (int i = 0; i < index - 1 && cur->next != NULL; i++)
        cur = cur->next;                               ⟦walk⟧
    if (cur->next == NULL) {          /* at the end */
        insertTail(list, value);
        return;
    }
    Node *newNode = malloc(sizeof(Node));              ⟦malloc⟧
    newNode->data = value;                             ⟦data⟧
    newNode->prev = cur;                               ⟦prev⟧
    newNode->next = cur->next;                         ⟦next⟧
    cur->next->prev = newNode;                         ⟦fixNextPrev⟧
    cur->next = newNode;                               ⟦fixCurNext⟧
}`,
  },

  'dll-delete': {
    title: 'deleteValue()',
    source: `${DLL_TYPES}
void deleteValue(List *list, int value) {
    Node *cur = list->head;                            ⟦start⟧
    while (cur != NULL && cur->data != value)          ⟦check⟧
        cur = cur->next;                               ⟦walk⟧
    if (cur == NULL) return;          /* not found */  ⟦notFound⟧

    if (cur->prev != NULL)
        cur->prev->next = cur->next;                   ⟦fixPrevNext⟧
    else
        list->head = cur->next;                        ⟦head⟧
    if (cur->next != NULL)
        cur->next->prev = cur->prev;                   ⟦fixNextPrev⟧
    else
        list->tail = cur->prev;                        ⟦tail⟧

    free(cur);                                         ⟦free⟧
    cur = NULL;          /* never leave it dangling */ ⟦null⟧
}`,
  },

  'bst-overview': {
    title: 'Binary search tree: types & traversal',
    source: `${TREE_TYPES}
/* In-order traversal visits keys in sorted order. */
void inorder(const Node *n) {
    if (n == NULL) return;
    inorder(n->left);
    printf("%d ", n->data);
    inorder(n->right);
}`,
  },

  'bst-insert': {
    title: 'insert()',
    source: `${TREE_TYPES}
void insert(Tree *t, int value) {
    Node *newNode = malloc(sizeof(Node));          ⟦malloc⟧
    newNode->data = value;                         ⟦data⟧
    newNode->left = newNode->right = NULL;         ⟦nulls⟧
    if (t->root == NULL) {
        t->root = newNode;      /* empty tree */   ⟦empty⟧
        return;
    }
    Node *cur = t->root;                           ⟦start⟧
    while (1) {
        if (value < cur->data) {                   ⟦cmp⟧
            if (cur->left == NULL) {
                cur->left = newNode;               ⟦linkLeft⟧
                return;
            }
            cur = cur->left;                       ⟦goLeft⟧
        } else {
            if (cur->right == NULL) {
                cur->right = newNode;              ⟦linkRight⟧
                return;
            }
            cur = cur->right;                      ⟦goRight⟧
        }
    }
}`,
  },

  'bst-delete': {
    title: 'delete()',
    source: `${TREE_TYPES}
void delete(Tree *t, int value) {
    Node *parent = NULL, *cur = t->root;                   ⟦start⟧
    while (cur != NULL && cur->data != value) {            ⟦search⟧
        parent = cur;                                      ⟦descend⟧
        cur = (value < cur->data) ? cur->left : cur->right; ⟦descend⟧
    }
    if (cur == NULL) return;               /* not found */ ⟦notFound⟧

    /* Case 3: two children -> copy in the in-order successor */
    if (cur->left != NULL && cur->right != NULL) {         ⟦twoKids⟧
        Node *succParent = cur, *succ = cur->right;        ⟦succStart⟧
        while (succ->left != NULL) {
            succParent = succ;                             ⟦succWalk⟧
            succ = succ->left;                             ⟦succWalk⟧
        }
        cur->data = succ->data;                            ⟦copy⟧
        parent = succParent;                               ⟦retarget⟧
        cur = succ;          /* now remove the successor */ ⟦retarget⟧
    }

    /* Cases 1 & 2: cur has zero or one child */
    Node *child = (cur->left != NULL) ? cur->left : cur->right; ⟦child⟧
    if (parent == NULL)
        t->root = child;                                   ⟦rootLink⟧
    else if (parent->left == cur)
        parent->left = child;                              ⟦parentLeft⟧
    else
        parent->right = child;                             ⟦parentRight⟧
    free(cur);                                             ⟦free⟧
    cur = NULL;                                            ⟦null⟧
}`,
  },

  'graph-overview': {
    title: 'Graph (adjacency list): types',
    source: `${GRAPH_TYPES}
bool hasEdge(const Graph *g, int u, int v) {
    for (AdjNode *p = g->adj[u]; p != NULL; p = p->next)
        if (p->vertex == v)
            return true;
    return false;
}`,
  },

  'graph-add-vertex': {
    title: 'addVertex()',
    source: `${GRAPH_TYPES}
int addVertex(Graph *g) {
    for (int v = 0; v < MAX_VERTICES; v++) {   ⟦scan⟧
        if (!g->exists[v]) {
            g->exists[v] = true;               ⟦mark⟧
            g->adj[v] = NULL;  /* no edges */  ⟦null⟧
            return v;
        }
    }
    return -1;                 /* graph full */
}`,
  },

  'graph-remove-vertex': {
    title: 'removeVertex()',
    source: `${GRAPH_TYPES}${REMOVE_FROM_LIST}
void removeVertex(Graph *g, int v) {
    AdjNode *cur = g->adj[v];                      ⟦start⟧
    while (cur != NULL) {
        /* delete the mirror edge from the neighbour's list */
        removeFromList(&g->adj[cur->vertex], v);   ⟦other⟧
        AdjNode *next = cur->next;                 ⟦saveNext⟧
        free(cur);                                 ⟦freeCur⟧
        cur = next;                                ⟦advanceCur⟧
    }
    g->adj[v] = NULL;      /* was dangling! */     ⟦nullHead⟧
    g->exists[v] = false;                          ⟦unmark⟧
}`,
  },

  'graph-add-edge': {
    title: 'addEdge()',
    source: `${GRAPH_TYPES}${NEW_ADJ_NODE}
/* Undirected: store the edge in both lists, inserting at the head (O(1)). */
void addEdge(Graph *g, int u, int v) {
    AdjNode *n = newAdjNode(v);     ⟦mallocV⟧
    n->next = g->adj[u];            ⟦linkV⟧
    g->adj[u] = n;                  ⟦headU⟧

    n = newAdjNode(u);              ⟦mallocU⟧
    n->next = g->adj[v];            ⟦linkU⟧
    g->adj[v] = n;                  ⟦headV⟧
}`,
  },

  'graph-remove-edge': {
    title: 'removeEdge()',
    source: `${GRAPH_TYPES}${REMOVE_FROM_LIST}
void removeEdge(Graph *g, int u, int v) {
    removeFromList(&g->adj[u], v);  ⟦callU⟧
    removeFromList(&g->adj[v], u);  ⟦callV⟧
}`,
  },
} as const satisfies Record<string, { title: string; source: string }>;

export type SnippetId = keyof typeof SNIPPET_SOURCES;
